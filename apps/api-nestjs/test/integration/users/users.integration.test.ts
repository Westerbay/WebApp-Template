import { usersPageSchema } from "@workspace/contracts/users"
import request from "supertest"
import { expect, it, onTestFinished } from "vitest"
import { eq, inArray } from "drizzle-orm"
import { schema } from "@workspace/database"
import { createApiApp } from "../../../src/bootstrap/create-app.js"
import { createDrizzleUsersReader } from "../../../src/modules/users/infrastructure/repositories/drizzle-users-reader.js"
import { database } from "../../support/auth.harness.js"
import type { CurrentUser } from "@workspace/contracts/identity"

const paginationUsers = ["001", "002", "003"].map((suffix) => ({
  id: `pagination-test-${suffix}`,
  name: "Même nom",
  email: `pagination-test-${suffix}@example.test`,
  emailVerified: true,
}))

const searchUsers = [
  { name: "Needle Search One", email: "first" },
  { name: "Needle Search Two", email: "second" },
  { name: "100% literal_under\\slash", email: "literal" },
  { name: "1000 literalXunder/slash", email: "other" },
].map(({ name, email }, index) => ({
  id: `search-test-00${index + 1}`,
  name,
  email: `${email}@users-search.example.test`,
  emailVerified: true,
}))

async function openUsersApi(fixtures: Array<CurrentUser>) {
  const [actor] = fixtures
  if (!actor) throw new Error("An authenticated user is required")
  await database.db.insert(schema.user).values(fixtures)
  onTestFinished(async () => {
    const ids = fixtures.map(({ id }) => id)
    await database.db.delete(schema.user).where(inArray(schema.user.id, ids))
  })

  const app = await createApiApp({
    authHandler: (_request, response) => response.sendStatus(404),
    getSession: async () => ({ user: actor, session: { id: "users-session" } }),
    readinessProbe: database.ready,
    readUsers: createDrizzleUsersReader(database.db),
  })
  onTestFinished(() => app.close())
  await app.init()
  return async (query: {
    search?: string
    cursor?: string
    limit?: number
  }) => {
    const response = await request(app.getHttpServer())
      .get("/api/users")
      .query(query)
      .expect(200)
    const page = usersPageSchema.parse(response.body)
    expect(response.body).toEqual(page)
    return page
  }
}

it("continues after the cursor row is deleted", async () => {
  const list = await openUsersApi(paginationUsers)
  const first = await list({ limit: 1, cursor: "pagination-test-000" })
  expect(first).toEqual({
    items: [paginationUsers[0]],
    nextCursor: "pagination-test-001",
  })
  if (!first.nextCursor) throw new Error("Missing first page cursor")
  await database.db
    .delete(schema.user)
    .where(eq(schema.user.id, first.nextCursor))
  const next = await list({ limit: 1, cursor: first.nextCursor })
  expect(next.items).toEqual([paginationUsers[1]])
})

type ListUsers = Awaited<ReturnType<typeof openUsersApi>>

async function listAllIds(list: ListUsers, search?: string) {
  const seen = new Set<string>()
  let cursor: string | null = null
  do {
    const page = await list({ search, limit: 7, cursor: cursor ?? undefined })
    expect(page.items.length).toBeLessThanOrEqual(7)
    for (const user of page.items) {
      expect(Object.keys(user).sort()).toEqual([
        "email",
        "emailVerified",
        "id",
        "name",
      ])
      expect(seen.has(user.id)).toBe(false)
      seen.add(user.id)
    }
    if (page.nextCursor !== null) expect(page.items.length).toBeGreaterThan(0)
    cursor = page.nextCursor
  } while (cursor !== null)
  return [...seen]
}

it("traverses all PostgreSQL users once and only exposes public fields", async () => {
  const list = await openUsersApi(paginationUsers)
  const expected = await database.db
    .select({ id: schema.user.id })
    .from(schema.user)
    .orderBy(schema.user.id)
  expect(await listAllIds(list)).toEqual(expected.map((user) => user.id))
})

it("normalizes name searches and keeps cursors within the matching rows", async () => {
  const list = await openUsersApi(searchUsers)
  const first = await list({ search: "  nEeDlE sEaRcH  ", limit: 1 })
  expect(first).toEqual({
    items: [searchUsers[0]],
    nextCursor: "search-test-001",
  })
  if (!first.nextCursor) throw new Error("Missing first page cursor")
  const next = await list({
    search: "needle search",
    limit: 1,
    cursor: first.nextCursor,
  })
  expect(next).toEqual({ items: [searchUsers[1]], nextCursor: null })
})

it("matches email case-insensitively and returns an empty page for unknown users", async () => {
  const list = await openUsersApi(searchUsers)
  expect(await list({ search: "FIRST@USERS-SEARCH" })).toEqual({
    items: [searchUsers[0]],
    nextCursor: null,
  })
  expect(await list({ search: "no-user-matches-this-search" })).toEqual({
    items: [],
    nextCursor: null,
  })
})

it.each(["%", "_", "\\"])("treats %s literally in a search", async (search) => {
  const list = await openUsersApi(searchUsers)
  // Seeded addresses may also contain underscores. Compare SQL with literal string matching.
  const users = await database.db
    .select({
      id: schema.user.id,
      email: schema.user.email,
      name: schema.user.name,
    })
    .from(schema.user)
    .orderBy(schema.user.id)
  const expected = users
    .filter(
      ({ email, name }) => email.includes(search) || name.includes(search)
    )
    .map(({ id }) => id)
  expect(expected).toContain("search-test-003")
  expect(expected).not.toContain("search-test-004")
  expect(await listAllIds(list, search)).toEqual(expected)
})
