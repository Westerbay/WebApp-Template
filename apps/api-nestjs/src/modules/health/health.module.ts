import { Module } from "@nestjs/common"
import { CheckReadinessUseCase } from "./application/use-cases/check-readiness.use-case.js"
import { HealthController } from "./presentation/health.controller.js"
import type { DynamicModule } from "@nestjs/common"
import type { ReadinessProbe } from "./application/ports/readiness-probe.port.js"

@Module({ controllers: [HealthController] })
export class HealthModule {
  static register(probe: ReadinessProbe, timeoutMs: number): DynamicModule {
    return {
      module: HealthModule,
      providers: [
        {
          provide: CheckReadinessUseCase,
          useValue: new CheckReadinessUseCase(probe, timeoutMs),
        },
      ],
    }
  }
}
