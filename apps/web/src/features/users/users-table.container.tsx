import { useUsersTable } from "./hooks/use-users-table"
import { UsersTableView } from "./users-table.view"

export function UsersTableContainer() {
  const table = useUsersTable()
  return <UsersTableView {...table} />
}
