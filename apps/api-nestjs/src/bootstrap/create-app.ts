import "reflect-metadata"
import { NestFactory } from "@nestjs/core"
import cors from "cors"
import express from "express"
import { Logger as PinoNestLogger } from "nestjs-pino"
import { apiConfig } from "../config/api.config.js"
import { requestContext } from "../shared/presentation/middleware/request-context.js"
import { createApiLogger } from "../shared/infrastructure/logging/logging.js"
import { createHttpLogging } from "../shared/infrastructure/logging/http-logging.js"
import { AppModule } from "./app.module.js"
import type { INestApplication } from "@nestjs/common"
import type { ApiDependencies } from "./dependencies.js"

function setAuthClientIp(
  request: express.Request,
  _response: express.Response,
  next: express.NextFunction
) {
  // The socket peer is authoritative until a specific trusted proxy is configured.
  request.headers["x-auth-client-ip"] =
    request.socket.remoteAddress ?? "127.0.0.1"
  next()
}

export async function createApiApp(
  dependencies: ApiDependencies
): Promise<INestApplication> {
  const logger = dependencies.logger ?? createApiLogger("test")
  const httpLogging = createHttpLogging(logger)

  const module = AppModule.register(dependencies, httpLogging.module)
  const app = await NestFactory.create(module, {
    bodyParser: false,
    bufferLogs: true,
    abortOnError: false,
  })
  try {
    app.useLogger(app.get(PinoNestLogger))
    const expressApp = app.getHttpAdapter().getInstance()

    expressApp.use(httpLogging.middleware)
    if (dependencies.metrics) expressApp.use(dependencies.metrics.middleware)
    expressApp.use(requestContext)
    expressApp.use(
      cors({
        origin: dependencies.allowedOrigin ?? apiConfig.defaultAllowedOrigin,
        credentials: true,
        allowedHeaders: ["Content-Type", "Authorization"],
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      })
    )
    expressApp.use("/api/auth", setAuthClientIp, dependencies.authHandler)
    expressApp.use(express.json())

    return app
  } catch (error) {
    try {
      await app.close()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], "API_HTTP_SETUP_FAILED", {
        cause: error,
      })
    }
    throw error
  }
}
