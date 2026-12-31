import { Module } from "@nestjs/common"
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core"
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler"
import { ZodSerializerInterceptor, ZodValidationPipe } from "nestjs-zod"
import { apiConfig } from "../config/api.config.js"
import { HealthModule } from "../modules/health/health.module.js"
import { IdentityModule } from "../modules/identity/identity.module.js"
import { AuthGuard } from "../modules/identity/presentation/guards/auth.guard.js"
import { UsersModule } from "../modules/users/users.module.js"
import { HttpErrorFilter } from "../shared/presentation/filters/http-error.filter.js"
import { apiThrottlerOptions } from "../shared/presentation/decorators/rate-limit.config.js"
import type { DynamicModule } from "@nestjs/common"
import type { ApiDependencies } from "./dependencies.js"

@Module({
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
  ],
})
export class AppModule {
  static register(
    dependencies: ApiDependencies,
    logging: DynamicModule
  ): DynamicModule {
    return {
      module: AppModule,
      imports: [
        logging,
        ThrottlerModule.forRoot({
          ...apiThrottlerOptions,
          storage: dependencies.rateLimitStorage,
        }),
        HealthModule.register(
          dependencies.readinessProbe,
          dependencies.readinessTimeoutMs ?? apiConfig.readinessTimeoutMs
        ),
        IdentityModule.register(dependencies.getSession),
        UsersModule.register(dependencies.readUsers),
      ],
    }
  }
}
