import { spawnSync } from "node:child_process"
import { beforeEach, expect, it, onTestFinished } from "vitest"
import { schema } from "@workspace/database"
import { eq, inArray } from "drizzle-orm"
import { database, dispatcher, post } from "../../support/auth.harness.js"
import { expireRateLimitWindow, requestReset, signIn } from "./requests.js"

const verifiedEmail = "verified@example.test"
const unverifiedEmail = "unverified@example.test"

beforeEach(expireRateLimitWindow)

function seed(...args: Array<string>) {
  const result = spawnSync(process.execPath, ["dist/cli/seed.js", ...args], {
    encoding: "utf8",
  })
  if (result.error) throw result.error
  if (result.signal) throw new Error(`Seed terminated by ${result.signal}`)
  return result
}

function restoreFixtures() {
  const result = seed("--all")
  expect(result.status, result.stderr).toBe(0)
}

function findFixtures() {
  return database.db.query.user.findMany({
    where: inArray(schema.user.email, [verifiedEmail, unverifiedEmail]),
  })
}

async function fixturePair() {
  const fixtures = await findFixtures()
  expect(fixtures).toHaveLength(2)
  const verified = fixtures.find((user) => user.email === verifiedEmail)
  const unverified = fixtures.find((user) => user.email === unverifiedEmail)
  if (!verified || !unverified) throw new Error("Missing auth fixtures")
  return { verified, unverified }
}

function credential(userId: string) {
  return database.db.query.account.findFirst({
    where: eq(schema.account.userId, userId),
  })
}

async function corruptCredential(userId: string, password: string) {
  await database.db
    .update(schema.user)
    .set({ emailVerified: false })
    .where(eq(schema.user.id, userId))
  await database.db
    .update(schema.account)
    .set({ password })
    .where(eq(schema.account.userId, userId))
}

async function expectNoAuthArtifacts() {
  expect(await database.db.query.session.findMany()).toEqual([])
  expect(await database.db.query.verification.findMany()).toEqual([])
}

it("creates both deterministic auth fixtures without sessions", async () => {
  const { verified, unverified } = await fixturePair()
  expect(verified.emailVerified).toBe(true)
  expect(unverified.emailVerified).toBe(false)
  await expectNoAuthArtifacts()
})

it("rolls back the complete fixture replacement when an insert fails", async () => {
  const { verified, unverified } = await fixturePair()
  await database.db.delete(schema.user).where(eq(schema.user.id, unverified.id))
  onTestFinished(async () => {
    await database.db
      .delete(schema.user)
      .where(eq(schema.user.id, unverified.id))
    restoreFixtures()
  })
  const blocker = {
    id: unverified.id,
    email: "fixture-id-blocker@example.test",
    emailVerified: true,
    name: "Non-fixture blocker",
  }
  await database.db.insert(schema.user).values(blocker)
  await corruptCredential(verified.id, "rollback-proof-hash")

  expect(seed("--all").status).not.toBe(0)
  expect(
    await database.db.query.user.findFirst({
      where: eq(schema.user.id, verified.id),
    })
  ).toMatchObject({ emailVerified: false })
  expect(await credential(verified.id)).toMatchObject({
    password: "rollback-proof-hash",
  })
  expect(
    await database.db.query.user.findFirst({
      where: eq(schema.user.id, unverified.id),
    })
  ).toMatchObject(blocker)
})

it("restores recognized fixtures deterministically with --all", async () => {
  const { verified, unverified } = await fixturePair()
  await corruptCredential(verified.id, "existing-password-hash")
  await database.db
    .update(schema.user)
    .set({ emailVerified: true })
    .where(eq(schema.user.id, unverified.id))

  restoreFixtures()
  const restored = await fixturePair()
  expect(restored.verified).toMatchObject({
    id: verified.id,
    emailVerified: true,
  })
  expect(restored.unverified).toMatchObject({
    id: unverified.id,
    emailVerified: false,
  })
  const account = await credential(restored.verified.id)
  expect(account?.password).toBeTruthy()
  expect(account?.password).not.toBe("existing-password-hash")
  const cookie = await signIn(verified.email)
  await post("/sign-out", {}).set("Cookie", cookie).expect(200)
  await expectNoAuthArtifacts()
})

async function insertUnrelatedVerification() {
  const user = {
    id: "cleanup-other-user",
    name: "Other",
    email: "other@example.test",
  }
  const id = "cleanup-unrelated-verification"
  await database.db.insert(schema.user).values(user)
  onTestFinished(async () => {
    await database.db
      .delete(schema.verification)
      .where(eq(schema.verification.id, id))
    await database.db.delete(schema.user).where(eq(schema.user.id, user.id))
  })
  await database.db.insert(schema.verification).values({
    id,
    identifier: "cleanup-unrelated",
    value: user.id,
    expiresAt: new Date(Date.now() + 60_000),
  })
  return { user, id }
}

async function expectCollisionRefused() {
  const collision = {
    id: "reserved-address-collision",
    email: verifiedEmail,
    name: "Real local account",
    emailVerified: true,
  }
  await database.db.insert(schema.user).values(collision)
  try {
    expect(seed("--all").status).not.toBe(0)
    expect(
      await database.db.query.user.findFirst({
        where: eq(schema.user.id, collision.id),
      })
    ).toMatchObject(collision)
  } finally {
    await database.db
      .delete(schema.user)
      .where(eq(schema.user.id, collision.id))
  }
}

it("cleans only fixture-owned reset tokens and protects unrelated users during reseeding", async () => {
  const { verified } = await fixturePair()
  await requestReset(verified.email).expect(200)
  await dispatcher.drain()
  const owned = eq(schema.verification.value, verified.id)
  expect(
    await database.db.query.verification.findFirst({ where: owned })
  ).toBeTruthy()

  const unrelated = await insertUnrelatedVerification()
  const cleanup = seed("--scenario", "auth", "--clean")
  onTestFinished(restoreFixtures)
  expect(cleanup.status, cleanup.stderr).toBe(0)
  expect(await findFixtures()).toEqual([])
  expect(
    await database.db.query.verification.findFirst({ where: owned })
  ).toBeUndefined()
  expect(
    await database.db.query.verification.findFirst({
      where: eq(schema.verification.id, unrelated.id),
    })
  ).toMatchObject({ value: unrelated.user.id })
  await expectCollisionRefused()
  expect(
    await database.db.query.user.findFirst({
      where: eq(schema.user.id, unrelated.user.id),
    })
  ).toMatchObject(unrelated.user)
})
