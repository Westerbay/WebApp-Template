import { eq } from "drizzle-orm"
import { schema } from "@workspace/database"
import request from "supertest"
import { expect, onTestFinished } from "vitest"
import {
  app,
  cookieHeader,
  database,
  dispatcher,
  latestMailUrl,
  origin,
  password,
  post,
} from "../../support/auth.harness.js"
import { authConfig } from "../../../src/modules/identity/infrastructure/better-auth/auth.config.js"

// These tests share the same loopback peer and a single owned PostgreSQL database.
export async function expireRateLimitWindow() {
  const windowMs = authConfig.rateLimit.windowSeconds * 1000
  await database.db
    .update(schema.rateLimit)
    .set({ lastRequest: Date.now() - windowMs })
}

export function followLink(url: URL) {
  return request(app.getHttpServer()).get(`${url.pathname}${url.search}`)
}

export function currentUser(cookie: string) {
  return request(app.getHttpServer()).get("/api/me").set("Cookie", cookie)
}

export async function signUp(email: string, name = "Camille") {
  const signup = await post("/sign-up/email", {
    email,
    password,
    name,
    callbackURL: `${origin}/adresse-confirmee`,
  }).expect(200)
  const user = await database.db.query.user.findFirst({
    where: eq(schema.user.email, email),
  })
  if (!user) throw new Error("Missing registered user")
  onTestFinished(async () => {
    await dispatcher.drain()
    await database.db
      .delete(schema.verification)
      .where(eq(schema.verification.value, user.id))
    await database.db.delete(schema.user).where(eq(schema.user.id, user.id))
  })
  expect(signup.headers["set-cookie"]).toBeUndefined()
  return new URL(await latestMailUrl())
}

export async function verifyEmail(url: URL) {
  const response = await followLink(url).expect(302)
  expect(response.headers.location).toBe(`${origin}/adresse-confirmee`)
}

export async function signIn(email: string, secret = password) {
  const login = await post("/sign-in/email", {
    email,
    password: secret,
  }).expect(200)
  return cookieHeader(login.headers["set-cookie"])
}

export function requestReset(
  email: string,
  redirectTo = `${origin}/nouveau-mot-de-passe`
) {
  return post("/request-password-reset", { email, redirectTo })
}
