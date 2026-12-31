import { it } from "vitest"
import { createDatabase } from "@workspace/database"
import request from "supertest"
import { createApiApp } from "../../src/bootstrap/create-app.js"
import { origin } from "../support/auth.harness.js"

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL!

it("keeps liveness available when a real database client is unavailable", async () => {
  const unavailableDatabase = createDatabase(databaseUrl)
  await unavailableDatabase.close()
  const healthApp = await createApiApp({
    authHandler: (_request, response) => response.sendStatus(404),
    getSession: () => Promise.resolve(null),
    readUsers: async () => [],
    readinessProbe: unavailableDatabase.ready,
    readinessTimeoutMs: 20,
    allowedOrigin: origin,
  })
  await healthApp.init()
  try {
    await request(healthApp.getHttpServer())
      .get("/health/live")
      .expect(200, { status: "ok" })
    await request(healthApp.getHttpServer()).get("/health/ready").expect(503)
  } finally {
    await healthApp.close()
  }
})
