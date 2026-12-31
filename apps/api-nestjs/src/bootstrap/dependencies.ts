import type { ThrottlerStorage } from "@nestjs/throttler"
import type { RequestHandler } from "express"
import type { Logger } from "pino"
import type { SessionReader } from "../modules/identity/application/ports/session-reader.port.js"
import type { UsersReader } from "../modules/users/application/ports/users-reader.port.js"
import type { ReadinessProbe } from "../modules/health/application/ports/readiness-probe.port.js"
import type { ApiMetrics } from "../shared/infrastructure/observability/metrics.js"

export type ApiDependencies = Readonly<{
  authHandler: RequestHandler
  getSession: SessionReader<Headers>
  readUsers: UsersReader
  readinessProbe: ReadinessProbe
  allowedOrigin?: string
  readinessTimeoutMs?: number
  logger?: Logger
  rateLimitStorage?: ThrottlerStorage
  metrics?: ApiMetrics
}>
