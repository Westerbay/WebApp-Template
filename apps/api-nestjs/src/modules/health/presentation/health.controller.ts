import { Controller, Get } from "@nestjs/common"
import {
  ApiOkResponse,
  ApiProperty,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger"

import { Public } from "../../../shared/presentation/auth/session.decorators.js"
import { ApiErrorDto } from "../../../shared/presentation/dtos/api-error.dto.js"
import { SkipRateLimit } from "../../../shared/presentation/decorators/rate-limit.decorators.js"
import { CheckReadinessUseCase } from "../application/use-cases/check-readiness.use-case.js"

class HealthResponseDto {
  @ApiProperty({ enum: ["ok"] })
  status!: "ok"
}

@Controller("health")
@SkipRateLimit()
export class HealthController {
  constructor(private readonly checkReadiness: CheckReadinessUseCase) {}

  @Public()
  @Get("live")
  live(): HealthResponseDto {
    return { status: "ok" }
  }

  @Public()
  @Get("ready")
  @ApiOkResponse({ type: HealthResponseDto })
  @ApiServiceUnavailableResponse({ type: ApiErrorDto })
  async ready(): Promise<HealthResponseDto> {
    await this.checkReadiness.execute()
    return { status: "ok" }
  }
}
