import { and, asc, gt, ilike, or } from "drizzle-orm"
import { schema } from "@workspace/database"
import type { Database } from "@workspace/database"
import type { UsersReader } from "../../application/ports/users-reader.port.js"

function escapeLikePattern(value: string) {
  // Treat SQL LIKE metacharacters as literal search text.
  return value.replace(/[\\%_]/g, "\\$&")
}

export function createDrizzleUsersReader(database: Database): UsersReader {
  return async ({ cursor, limit, search }) => {
    let searchFilter
    if (search) {
      const pattern = `%${escapeLikePattern(search)}%`
      searchFilter = or(
        ilike(schema.user.name, pattern),
        ilike(schema.user.email, pattern)
      )
    }
    let cursorFilter
    if (cursor !== undefined) cursorFilter = gt(schema.user.id, cursor)
    return await database
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        emailVerified: schema.user.emailVerified,
      })
      .from(schema.user)
      .where(and(cursorFilter, searchFilter))
      .orderBy(asc(schema.user.id))
      .limit(limit)
  }
}
