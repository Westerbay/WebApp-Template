import { Controller, Get, HttpStatus, Query } from "@nestjs/common"
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"
import { ApiErrorDto } from "../../../../shared/presentation/dtos/api-error.dto.js"
import { CurrentUser } from "../../../../shared/presentation/auth/session.decorators.js"
import { ListUsersUseCase } from "../../application/use-cases/list-users.use-case.js"
import { UsersPageDto, UsersQueryDto } from "../dtos/users.dto.js"
import type { VerifiedUser } from "../../../../shared/domain/verified-user.js"

@Controller("api/users")
export class UsersController {
  constructor(private readonly listUsers: ListUsersUseCase) {}

  @Get()
  @ApiCookieAuth()
  @ApiUnauthorizedResponse({
    description: "Authentication required",
    type: ApiErrorDto,
  })
  @ApiForbiddenResponse({
    description: "Verified email required",
    type: ApiErrorDto,
  })
  @ApiBadRequestResponse({
    description: "Invalid pagination or search parameters",
    type: ApiErrorDto,
  })
  @ZodResponse({ status: HttpStatus.OK, type: UsersPageDto })
  list(
    @CurrentUser() actor: VerifiedUser,
    @Query() query: UsersQueryDto
  ): Promise<UsersPageDto> {
    return this.listUsers.execute(actor, query)
  }
}
