import { PassThrough } from "node:stream"
import request from "supertest"
import { expect, onTestFinished } from "vitest"
import { createApiApp } from "../../../../src/bootstrap/create-app.js"
import { createApiLogger } from "../../../../src/shared/infrastructure/logging/logging.js"
import { createApiMetrics } from "../../../../src/shared/infrastructure/observability/metrics.js"
import type { RequestHandler } from "express"

export async function createObservedApi(authHandler: RequestHandler) {
  const metrics = createApiMetrics("test", "test-release")
  onTestFinished(() => metrics.close())
  const destination = new PassThrough()
  let logs = ""
  destination.on("data", (chunk) => {
    logs += chunk.toString()
  })
  const app = await createApiApp({
    authHandler,
    metrics,
    logger: createApiLogger("staging", destination),
    getSession: async () => null,
    readUsers: async () => [],
    readinessProbe: async () => {},
  })
  onTestFinished(() => app.close())
  await app.init()
  return {
    http: request(app.getHttpServer()),
    readLogs: () => logs,
    registry: metrics.registry,
  }
}

export function requestCount(
  route: string,
  status: string,
  value: number,
  method?: "GET" | "POST"
) {
  return expect.objectContaining({
    value,
    labels: expect.objectContaining(
      method ? { route, status, method } : { route, status }
    ),
  })
}
