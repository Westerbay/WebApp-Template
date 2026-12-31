import { Injectable } from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { ResolveSessionUseCase } from "../../application/use-cases/resolve-session.use-case.js"
import {
  CURRENT_USER,
  IS_PUBLIC,
} from "../../../../shared/presentation/auth/session.decorators.js"
import type { SessionRequest } from "../../../../shared/presentation/auth/session.decorators.js"
import type { CanActivate, ExecutionContext } from "@nestjs/common"

function requestHeaders(request: SessionRequest) {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item)
    } else if (value !== undefined) {
      headers.set(name, value)
    }
  }
  return headers
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly resolveSession: ResolveSessionUseCase<Headers>
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true

    const request = context.switchToHttp().getRequest<SessionRequest>()
    request[CURRENT_USER] = await this.resolveSession.execute(
      requestHeaders(request)
    )
    return true
  }
}
