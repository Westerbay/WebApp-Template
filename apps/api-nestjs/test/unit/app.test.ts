import { PassThrough } from "node:stream"
import request from "supertest"
import { describe, expect, it, onTestFinished, vi } from "vitest"

import { createApiApp } from "../../src/bootstrap/create-app.js"
import { createApiLogger } from "../../src/shared/infrastructure/logging/logging.js"
import type { RequestHandler } from "express"
import type { ApiDependencies } from "../../src/bootstrap/dependencies.js"
import type { AuthSession } from "../../src/modules/identity/application/ports/session-reader.port.js"

const inertAuthHandler: RequestHandler = (_request, response) =>
  response.sendStatus(404)

async function createTestApp(dependencies: Partial<ApiDependencies> = {}) {
  const app = await createApiApp({
    authHandler: inertAuthHandler,
    getSession: () => Promise.resolve(null),
    readUsers: async () => [],
    readinessProbe: () => Promise.resolve(),
    ...dependencies,
  })
  onTestFinished(() => app.close())
  return app
}

type SessionOverrides = Readonly<{
  email?: string
  emailVerified?: boolean
}>

function createSession(overrides: SessionOverrides = {}): AuthSession {
  return {
    user: {
      id: "user-1",
      name: "Ada Lovelace",
      email: overrides.email ?? "ada@example.test",
      emailVerified: overrides.emailVerified ?? true,
    },
    session: { id: "session-1" },
  }
}

describe("health probes", () => {
  it("returns readiness only after the database responds", async () => {
    const readinessProbe = vi.fn(() => Promise.resolve())
    const app = await createTestApp({ readinessProbe })
    await app.init()

    await request(app.getHttpServer())
      .get("/health/ready")
      .expect(200, { status: "ok" })
    expect(readinessProbe).toHaveBeenCalledOnce()
  })

  it("keeps liveness available and bounds readiness when the database stalls", async () => {
    const app = await createTestApp({
      readinessProbe: () => new Promise(() => {}),
      readinessTimeoutMs: 20,
    })
    await app.init()

    await request(app.getHttpServer())
      .get("/health/live")
      .expect(200, { status: "ok" })
    const response = await request(app.getHttpServer())
      .get("/health/ready")
      .expect(503)
    expect(response.body).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      message: "Service unavailable",
    })
  })
})

describe("HTTP request logging", () => {
  it("logs safe HTTP metadata with the response request id", async () => {
    const destination = new PassThrough()
    let output = ""
    destination.on("data", (chunk) => {
      output += chunk.toString()
    })
    const app = await createTestApp({
      logger: createApiLogger("staging", destination),
    })
    await app.init()

    const response = await request(app.getHttpServer())
      .get("/health/live?token=private-token")
      .set("Authorization", "Bearer private-authorization")
      .set("Cookie", "session=private-cookie")
      .expect(200)

    expect(output).toContain(
      `"requestId":"${response.headers["x-request-id"]}"`
    )
    expect(output).toContain('"method":"GET"')
    expect(output).toContain('"path":"/health/live"')
    expect(output).toContain('"status":200')
    expect(output).toContain('"durationMs":')
    expect(output).not.toContain("private-token")
    expect(output).not.toContain("private-authorization")
    expect(output).not.toContain("private-cookie")
  })
})

describe("authentication boundary", () => {
  it("delegates auth routes to the Better Auth handler boundary", async () => {
    const app = await createTestApp({
      authHandler: (incoming, response) =>
        response.status(200).json({ path: incoming.originalUrl }),
    })
    await app.listen(0, "127.0.0.1")

    await request(app.getHttpServer())
      .post("/api/auth/sign-up/email")
      .send({ email: "user@example.test" })
      .expect(200, { path: "/api/auth/sign-up/email" })
  })

  it("rejects protected Nest routes without a session", async () => {
    const app = await createTestApp()
    await app.init()

    const response = await request(app.getHttpServer())
      .get("/api/me")
      .expect(401)

    expect(response.body).toEqual({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      requestId: response.headers["x-request-id"],
    })
  })
})

describe("current user", () => {
  it("returns the authenticated identity from /api/me", async () => {
    const app = await createTestApp({
      getSession: () => Promise.resolve(createSession()),
    })
    await app.init()

    await request(app.getHttpServer()).get("/api/me").expect(200, {
      id: "user-1",
      name: "Ada Lovelace",
      email: "ada@example.test",
      emailVerified: true,
    })
  })

  it("rejects a session whose email identity is not verified", async () => {
    const app = await createTestApp({
      getSession: () =>
        Promise.resolve(createSession({ emailVerified: false })),
    })
    await app.init()

    const response = await request(app.getHttpServer())
      .get("/api/me")
      .expect(403)
    expect(response.body).toEqual({
      code: "FORBIDDEN",
      message: "Access forbidden",
      requestId: response.headers["x-request-id"],
    })
  })

  it("does not expose an invalid response or its validation details", async () => {
    const app = await createTestApp({
      getSession: () =>
        Promise.resolve(createSession({ email: "not-an-email" })),
    })
    await app.init()

    const response = await request(app.getHttpServer())
      .get("/api/me")
      .expect(500)

    expect(response.body).toEqual({
      code: "INTERNAL_ERROR",
      message: "Internal server error",
      requestId: response.headers["x-request-id"],
    })
    expect(JSON.stringify(response.body)).not.toContain("not-an-email")
  })
})

describe("users list", () => {
  it("protects the users list before invoking its data reader", async () => {
    const readUsers = vi.fn(async () => [])
    const anonymous = await createTestApp({ readUsers })
    await anonymous.init()
    await request(anonymous.getHttpServer()).get("/api/users").expect(401)
    const unverified = await createTestApp({
      readUsers,
      getSession: async () => createSession({ emailVerified: false }),
    })
    await unverified.init()
    await request(unverified.getHttpServer()).get("/api/users").expect(403)
    expect(readUsers).not.toHaveBeenCalled()
  })

  it("validates pagination before reading users and strips private fields from responses", async () => {
    const readUsers = vi.fn(async () => [
      { ...createSession().user, password: "private-hash" },
    ])
    const app = await createTestApp({
      readUsers,
      getSession: async () => createSession(),
    })
    await app.init()
    for (const query of [
      "limit=0",
      "limit=101",
      "limit=1.5",
      "limit=abc",
      "cursor=",
    ]) {
      await request(app.getHttpServer()).get(`/api/users?${query}`).expect(400)
    }
    expect(readUsers).not.toHaveBeenCalled()
    await request(app.getHttpServer())
      .get("/api/users?limit=2&cursor=previous")
      .expect(200, { items: [createSession().user], nextCursor: null })
    expect(readUsers).toHaveBeenCalledWith({ limit: 3, cursor: "previous" })
  })
})
