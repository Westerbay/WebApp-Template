import { createCursorPage } from "../../../../shared/application/pagination/cursor-page.js"
import { requireVerifiedUser } from "../../../../shared/domain/verified-user.js"
import type { UserProfile } from "../../../../shared/domain/verified-user.js"
import type { ListUsersInput } from "../dtos/list-users.input.js"
import type { UsersReader } from "../ports/users-reader.port.js"

export class ListUsersUseCase {
  constructor(private readonly readUsers: UsersReader) {}

  async execute(actor: UserProfile, input: ListUsersInput) {
    requireVerifiedUser(actor)
    const rows = await this.readUsers({ ...input, limit: input.limit + 1 })
    return createCursorPage(rows, input.limit, (user) => user.id)
  }
}
