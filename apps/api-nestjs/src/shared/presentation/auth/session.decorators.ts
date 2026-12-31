import { SetMetadata, createParamDecorator } from "@nestjs/common"
import type { ExecutionContext } from "@nestjs/common"
import type { Request } from "express"
import type { VerifiedUser } from "../../domain/verified-user.js"

export const IS_PUBLIC = Symbol("IS_PUBLIC")
export const CURRENT_USER = Symbol("CURRENT_USER")

export type SessionRequest = Request & { [CURRENT_USER]?: VerifiedUser }

export const Public = () => SetMetadata(IS_PUBLIC, true)

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<SessionRequest>()
    return request[CURRENT_USER]
  }
)
