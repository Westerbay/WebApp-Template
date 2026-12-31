import { Module } from "@nestjs/common"
import { ResolveSessionUseCase } from "./application/use-cases/resolve-session.use-case.js"
import { IdentityController } from "./presentation/controllers/identity.controller.js"
import { AuthGuard } from "./presentation/guards/auth.guard.js"
import type { DynamicModule } from "@nestjs/common"
import type { SessionReader } from "./application/ports/session-reader.port.js"

@Module({
  controllers: [IdentityController],
  providers: [AuthGuard],
  exports: [AuthGuard],
})
export class IdentityModule {
  static register(readSession: SessionReader<Headers>): DynamicModule {
    return {
      module: IdentityModule,
      providers: [
        {
          provide: ResolveSessionUseCase,
          useValue: new ResolveSessionUseCase(readSession),
        },
      ],
    }
  }
}
