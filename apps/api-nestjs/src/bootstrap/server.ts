import { setupOpenApi } from "../openapi/document.js"
import { startMetricsServer } from "../shared/infrastructure/observability/server.js"
import { createApiApp } from "./create-app.js"
import {
  connectDependencies,
  runtimeConfiguration,
  runtimeShutdown,
} from "./runtime.js"
import type { RuntimeResources } from "./runtime.js"

export async function startApi(
  source: Record<string, string | undefined> = process.env
) {
  const configuration = runtimeConfiguration(source)
  const { env, logger, observability } = configuration
  const resources: RuntimeResources = {}
  const shutdown = runtimeShutdown(resources, logger)

  try {
    const dependencies = await connectDependencies(resources, configuration)
    const app = await createApiApp(dependencies)
    resources.app = app
    if (source.NODE_ENV !== "production") setupOpenApi(app)
    await app.listen(env.API_PORT)
    if (resources.metrics) {
      resources.metricsServer = await startMetricsServer(resources.metrics, {
        host: observability.METRICS_HOST,
        port: observability.METRICS_PORT,
      })
    }
    logger.info({ event: "api.started", port: env.API_PORT })
    return shutdown
  } catch (error) {
    logger.error({ event: "api.startup_failed" })
    try {
      await shutdown()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], "API_STARTUP_FAILED", {
        cause: error,
      })
    }
    throw error
  }
}
