import { beforeEach, expect, it, vi } from "vitest"
import { schema } from "@workspace/database"
import { eq } from "drizzle-orm"
import {
  database,
  email,
  latestMailUrl,
  password,
  post,
} from "../../support/auth.harness.js"
import {
  currentUser,
  expireRateLimitWindow,
  followLink,
  requestReset,
  signIn,
  signUp,
  verifyEmail,
} from "./requests.js"

beforeEach(expireRateLimitWindow)

it("requires email verification, captures French mail, then requires explicit login", async () => {
  const verification = await signUp(email)
  await post("/sign-in/email", { email, password }).expect(403)
  await verifyEmail(verification)
  const cookie = await signIn(email)
  expect(cookie).toContain("HttpOnly")
  expect(cookie).toContain("SameSite=Lax")
  await currentUser(cookie).expect(200)
})

it("keeps authenticated identities isolated by their session cookies", async () => {
  const secondEmail = "second-user@example.test"
  await verifyEmail(await signUp(email))
  await verifyEmail(await signUp(secondEmail, "Morgan"))
  const firstCookie = await signIn(email)
  const secondCookie = await signIn(secondEmail)

  const [first, second] = await Promise.all([
    currentUser(firstCookie).expect(200),
    currentUser(secondCookie).expect(200),
  ])
  expect(first.body.email).toBe(email)
  expect(second.body.email).toBe(secondEmail)
  expect(first.body.id).not.toBe(second.body.id)
})

it("keeps email requests non-enumerating and rejects external callback URLs", async () => {
  await verifyEmail(await signUp(email))
  const unknownEmail = "unknown@example.test"
  const known = await requestReset(email).expect(200)
  const unknown = await requestReset(unknownEmail)
  expect(known.status).toBe(unknown.status)
  expect(known.body).toEqual(unknown.body)
  const knownResend = await post("/send-verification-email", { email })
  const unknownResend = await post("/send-verification-email", {
    email: unknownEmail,
  })
  expect(knownResend.status).toBe(unknownResend.status)
  expect(knownResend.body).toEqual(unknownResend.body)
  await requestReset(email, "https://evil.test/reset").expect(403)
})

it("resets the password once and revokes old sessions", async () => {
  await verifyEmail(await signUp(email))
  const cookie = await signIn(email)
  await requestReset(email).expect(200)
  const redirect = await followLink(new URL(await latestMailUrl())).expect(302)
  const token = new URL(
    redirect.headers.location ?? "http://invalid.test"
  ).searchParams.get("token")
  expect(token).toBeTruthy()

  const nextPassword = "New-Local-Only-2026!"
  await post("/reset-password", { token, newPassword: nextPassword }).expect(
    200
  )
  await post("/reset-password", { token, newPassword: password }).expect(400)
  await currentUser(cookie).expect(401)
  await post("/sign-in/email", { email, password }).expect(401)
  const nextCookie = await signIn(email, nextPassword)
  await post("/sign-out", {}).set("Cookie", nextCookie).expect(200)
  await currentUser(nextCookie).expect(401)
})

it("rejects expired reset tokens", async () => {
  await verifyEmail(await signUp(email))
  await requestReset(email).expect(200)
  const reset = new URL(await latestMailUrl())
  const user = await database.db.query.user.findFirst({
    where: eq(schema.user.email, email),
  })
  if (!user) throw new Error("Missing reset account")
  await database.db
    .update(schema.verification)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(schema.verification.value, user.id))
  const response = await followLink(reset)
  expect(response.headers.location).toContain("error=")
})

it("rejects verification at its expiry boundary", async () => {
  const verification = await signUp(email)
  const payload = verification.searchParams.get("token")?.split(".")[1]
  if (!payload) throw new Error("Missing test verification token")
  const expiration = JSON.parse(
    Buffer.from(payload, "base64url").toString()
  ).exp
  vi.useFakeTimers({ toFake: ["Date"] })
  try {
    vi.setSystemTime(expiration * 1000)
    const response = await followLink(verification).expect(302)
    expect(response.headers.location).toContain("error=")
  } finally {
    vi.useRealTimers()
  }
})

it("rejects expired sessions and hostile origins", async () => {
  await verifyEmail(await signUp(email))
  const cookie = await signIn(email)
  await post("/sign-out", {})
    .set("Cookie", cookie)
    .set("Origin", "https://evil.test")
    .expect(403)
  const identity = await currentUser(cookie).expect(200)
  await database.db
    .update(schema.session)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(schema.session.userId, identity.body.id))
  await currentUser(cookie).expect(401)
})

it("rate limits parallel attempts even when forwarded client headers change", async () => {
  const unknown = { email: "unknown@example.test" }
  const responses = await Promise.all(
    Array.from({ length: 8 }, (_, index) =>
      post("/send-verification-email", unknown)
        .set("x-forwarded-for", `192.0.2.${index}`)
        .set("x-auth-client-ip", `198.51.100.${index}`)
    )
  )
  expect(responses.filter((response) => response.status === 429)).toHaveLength(
    3
  )
  expect(responses.filter((response) => response.status === 200)).toHaveLength(
    5
  )
  await expireRateLimitWindow()
  await post("/send-verification-email", unknown).expect(200)
})
