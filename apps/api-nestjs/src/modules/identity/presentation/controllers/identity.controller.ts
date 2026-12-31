import { Controller, Get, HttpStatus } from "@nestjs/common"
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import { CurrentUser } from "../../../../shared/presentation/auth/session.decorators.js"
import { ApiErrorDto } from "../../../../shared/presentation/dtos/api-error.dto.js"
import { apiRateLimitConfig } from "../../../../shared/presentation/decorators/rate-limit.config.js"
import { RateLimit } from "../../../../shared/presentation/decorators/rate-limit.decorators.js"
import { CurrentUserDto } from "../dtos/current-user.dto.js"
import type { VerifiedUser } from "../../../../shared/domain/verified-user.js"

@Controller("api")
export class IdentityController {
  @Get("me")
  @RateLimit(apiRateLimitConfig.currentUser)
  @ApiCookieAuth()
  @ApiUnauthorizedResponse({
    description: "Authentication required",
    type: ApiErrorDto,
  })
  @ApiForbiddenResponse({
    description: "Verified email required",
    type: ApiErrorDto,
  })
  @ZodResponse({ status: HttpStatus.OK, type: CurrentUserDto })
  me(@CurrentUser() user: VerifiedUser): CurrentUserDto {
    return user
  }
}
