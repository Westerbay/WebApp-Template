import { betterAuth } from "better-auth"
import { createAuthEndpoint } from "better-auth/api"
import { expect, it } from "vitest"
import { createAuthHandler } from "../../../../src/modules/identity/infrastructure/better-auth/http-handler.js"
import {
  createObservedApi,
  requestCount,
} from "../observability/http-metrics-fixtures.js"

function createPluginAuthHandler() {
  const auth = betterAuth({
    baseURL: "http://localhost:3001",
    secret: "isolated-observability-test-secret-only",
    disabledPaths: ["/disabled"],
    plugins: [
      {
        id: "observability-test",
        endpoints: {
          inspect: createAuthEndpoint(
            "/inspect/:token",
            { method: "GET" },
            async (ctx) => ctx.json({ ok: true })
          ),
          inspectLatest: createAuthEndpoint(
            "/inspect/latest",
            { method: "POST" },
            async (ctx) => ctx.json({ ok: true })
          ),
          files: createAuthEndpoint(
            "/files/**",
            { method: "GET" },
            async (ctx) => ctx.json({ ok: true })
          ),
          disabled: createAuthEndpoint(
            "/disabled",
            { method: "GET" },
            async (ctx) => ctx.json({ ok: true })
          ),
          multiMethod: createAuthEndpoint(
            "/multiple/:id",
            { method: ["GET", "POST"] },
            async (ctx) => ctx.json({ ok: true })
          ),
          serverOnly: createAuthEndpoint(
            "/internal/:token",
            { method: "GET", metadata: { SERVER_ONLY: true } },
            async (ctx) => ctx.json({ ok: true })
          ),
        },
      },
    ],
  })
  return createAuthHandler(auth)
}

it("discovers plugin routes and core routes without exposing parameters in metrics or logs", async () => {
  const { http, registry, readLogs } = await createObservedApi(
    createPluginAuthHandler()
  )
  await http
    .get("/api/auth/inspect/private-token?secret=private-query")
    .expect(200)
  await http.post("/api/auth/inspect/latest").expect(200)
  await http.get("/api/auth/files/private-folder/private-file").expect(200)
  await http.get("/api/auth/ok").expect(200)
  await http.get("/api/auth/get-session").expect(200)
  await http.get("/api/auth/reset-password/private-token").expect(400)
  await http.get("/api/auth/multiple/private-id").expect(200)
  await http.post("/api/auth/multiple/private-id").expect(200)
  await http.get("/api/auth/disabled").expect(404)
  await http.get("/api/auth/internal/private-token").expect(404)
  await http.get("/api/auth/unknown/private-token").expect(404)

  const result = await registry.getMetricsAsJSON()
  const requests = result.find(
    (metric) => metric.name === "webapp_template_http_requests_total"
  )
  expect(requests?.values).toEqual(
    expect.arrayContaining([
      requestCount("/api/auth/inspect/:token", "200", 1, "GET"),
      requestCount("/api/auth/inspect/latest", "200", 1, "POST"),
      requestCount("/api/auth/files/**", "200", 1),
      requestCount("/api/auth/ok", "200", 1),
      requestCount("/api/auth/*", "404", 3),
      requestCount("/api/auth/get-session", "200", 1),
      requestCount("/api/auth/reset-password/:token", "400", 1),
      requestCount("/api/auth/multiple/:id", "200", 1, "GET"),
      requestCount("/api/auth/multiple/:id", "200", 1, "POST"),
    ])
  )
  const logs = readLogs()
  expect(logs).toContain('"route":"/api/auth/inspect/:token"')
  expect(JSON.stringify(result)).not.toContain("private-")
  expect(logs).not.toContain("private-")
  expect(logs).toContain('"path":"/api/auth/inspect/:token"')
  expect(logs).toContain('"path":"/api/auth/files/**"')
})
