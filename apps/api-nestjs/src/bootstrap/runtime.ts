import { createDatabase } from "@workspace/database"
import {
  MemoryEmailSender,
  createSmtpSender,
  getEmailConfig,
} from "@workspace/email"
import { getEnv } from "../config/env.js"
import { createDependencyProbe } from "../modules/health/infrastructure/dependency-probe.js"
import { createAuth } from "../modules/identity/infrastructure/better-auth/auth.js"
import { createAuthHandler } from "../modules/identity/infrastructure/better-auth/http-handler.js"
import { createProviderLogger } from "../modules/identity/infrastructure/better-auth/logging.js"
import { createSessionReader } from "../modules/identity/infrastructure/better-auth/session.js"
import { AuthEmailDispatcher } from "../modules/identity/infrastructure/email/auth-email-dispatcher.js"
import { createDrizzleUsersReader } from "../modules/users/infrastructure/repositories/drizzle-users-reader.js"
import { getLoggingConfig } from "../shared/infrastructure/logging/logging.config.js"
import { createApiLogger } from "../shared/infrastructure/logging/logging.js"
import { createApiMetrics } from "../shared/infrastructure/observability/metrics.js"
import { getObservabilityConfig } from "../shared/infrastructure/observability/observability.config.js"
import { ValkeyRateLimitStore } from "../shared/infrastructure/rate-limit/valkey-rate-limit-store.js"
import { getValkeyConfig } from "../shared/infrastructure/valkey/valkey.config.js"
import { createValkey } from "../shared/infrastructure/valkey/valkey.js"
import { createShutdown } from "./shutdown.js"
import type { INestApplication } from "@nestjs/common"
import type { Logger } from "pino"
import type { ApiMetrics } from "../shared/infrastructure/observability/metrics.js"
import type { MetricsServer } from "../shared/infrastructure/observability/server.js"
import type { ValkeyConnection } from "../shared/infrastructure/valkey/valkey.js"
import type { ApiDependencies } from "./dependencies.js"

export function runtimeConfiguration(
  source: Record<string, string | undefined>
) {
  // Reject configuration before opening clients, listeners or log destinations.
  const env = getEnv(source)
  const valkey = getValkeyConfig(source)
  const observability = getObservabilityConfig(source)
  const email = getEmailConfig(source)
  const logging = getLoggingConfig(env.APP_ENV, source)
  const logger = createApiLogger(env.APP_ENV, undefined, {
    ...logging,
    version: observability.APP_VERSION,
  })
  return { env, valkey, observability, email, logger }
}

type Configuration = ReturnType<typeof runtimeConfiguration>

// Record each resource before its first fallible operation. Startup failures and
// normal shutdown drain this exact set in the same order, including partial opens.
export interface RuntimeResources {
  app?: INestApplication
  emails?: AuthEmailDispatcher
  metricsServer?: MetricsServer
  metrics?: ApiMetrics
  valkey?: ValkeyConnection
  database?: ReturnType<typeof createDatabase>
}

export function runtimeShutdown(resources: RuntimeResources, logger: Logger) {
  return createShutdown(
    [
      { name: "server", close: () => resources.app?.close() },
      { name: "email", close: () => resources.emails?.close() },
      { name: "metrics-server", close: () => resources.metricsServer?.close() },
      { name: "metrics", close: () => resources.metrics?.close() },
      { name: "valkey", close: () => resources.valkey?.close() },
      { name: "database", close: () => resources.database?.close() },
    ],
    (event) => {
      if (event.event === "api.shutdown_failed") logger.error(event)
      else logger.info(event)
    }
  )
}

async function connectValkey(
  resources: RuntimeResources,
  { valkey, logger }: Configuration
) {
  if (valkey.VALKEY_ENABLED !== "true" || !valkey.VALKEY_URL) return
  const connection = createValkey(valkey.VALKEY_URL, () => {
    logger.warn({ event: "valkey.unavailable" })
  })
  resources.valkey = connection
  try {
    await connection.client.connect()
    await connection.ready()
  } catch (cause) {
    throw new Error("Valkey startup failed", { cause })
  }
}

function createDispatcher(
  { email, logger }: Configuration,
  metrics?: ApiMetrics
) {
  const sender =
    email.EMAIL_MODE === "memory"
      ? new MemoryEmailSender()
      : createSmtpSender(email)

  return new AuthEmailDispatcher(sender, (event) => {
    metrics?.recordEmail(event)
    if (event.event === "email.accepted") logger.info(event)
    else logger.error(event)
  })
}

export async function connectDependencies(
  resources: RuntimeResources,
  configuration: Configuration
): Promise<ApiDependencies> {
  const { env, observability, logger } = configuration
  await connectValkey(resources, configuration)
  const { valkey } = resources
  const database = createDatabase(env.DATABASE_URL)
  resources.database = database
  if (observability.METRICS_ENABLED === "true") {
    resources.metrics = createApiMetrics(
      env.APP_ENV,
      observability.APP_VERSION,
      {
        valkey: Boolean(valkey),
      }
    )
  }
  resources.emails = createDispatcher(configuration, resources.metrics)
  const auth = createAuth(
    database.db,
    env,
    resources.emails,
    createProviderLogger(logger)
  )

  return {
    authHandler: createAuthHandler(auth),
    getSession: createSessionReader(auth.api),
    readUsers: createDrizzleUsersReader(database.db),
    readinessProbe: createDependencyProbe(database.ready, valkey),
    rateLimitStorage: valkey
      ? new ValkeyRateLimitStore(
          valkey.client,
          configuration.valkey.VALKEY_NAMESPACE
        )
      : undefined,
    allowedOrigin: env.WEB_URL,
    logger,
    metrics: resources.metrics,
  }
}
