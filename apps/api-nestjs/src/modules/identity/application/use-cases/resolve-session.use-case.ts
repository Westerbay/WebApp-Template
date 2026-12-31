import { requireVerifiedUser } from "../../../../shared/domain/verified-user.js"
import type { SessionReader } from "../ports/session-reader.port.js"

export class ResolveSessionUseCase<TCredentials> {
  constructor(private readonly readSession: SessionReader<TCredentials>) {}

  async execute(credentials: TCredentials) {
    const session = await this.readSession(credentials)
    const user = session?.user
    requireVerifiedUser(user)
    return user
  }
}
