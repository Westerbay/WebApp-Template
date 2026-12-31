import type { UserProfile } from "../../../../shared/domain/verified-user.js"
import type { ListUsersInput } from "../dtos/list-users.input.js"

// Return at most limit rows in ascending id order, strictly after the cursor.
// Search text is a literal, case-insensitive substring of the name or email.
export type UsersReader = (input: ListUsersInput) => Promise<Array<UserProfile>>
