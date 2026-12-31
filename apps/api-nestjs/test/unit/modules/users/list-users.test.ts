import { expect, it, vi } from "vitest"
import { ListUsersUseCase } from "../../../../src/modules/users/application/use-cases/list-users.use-case.js"
import { EmailNotVerifiedError } from "../../../../src/shared/domain/errors/session-errors.js"

const actor = {
  id: "1",
  name: "Alice",
  email: "alice@example.test",
  emailVerified: true,
}

it("denies direct application access before querying users", async () => {
  const read = vi.fn(async () => [])
  const list = new ListUsersUseCase(read)
  await expect(
    list.execute({ ...actor, emailVerified: false }, { limit: 1 })
  ).rejects.toBeInstanceOf(EmailNotVerifiedError)
  expect(read).not.toHaveBeenCalled()
})

it("applies the cursor and filter while hiding the lookahead row", async () => {
  const read = vi.fn(async () => [actor, { ...actor, id: "2" }])
  const list = new ListUsersUseCase(read)
  const input = { limit: 1, cursor: "0", search: "ali" }
  await expect(list.execute(actor, input)).resolves.toEqual({
    items: [actor],
    nextCursor: actor.id,
  })
  expect(read).toHaveBeenCalledWith({ ...input, limit: 2 })
})
