import { users_title } from "@workspace/i18n/messages"
import { UsersTableHeader } from "./users-table-header"
import { UsersTableRow } from "./users-table-row"
import { UsersTableEmpty } from "./users-table-empty"
import type { HeaderGroup, Row } from "@tanstack/react-table"
import type { CurrentUser } from "@/lib/api/contracts"

interface UsersTableContentProps {
  headerGroups: HeaderGroup<CurrentUser>[]
  rows: Row<CurrentUser>[]
  columnCount: number
  titleId: string
  pending: boolean
}

export function UsersTableContent({
  headerGroups,
  rows,
  columnCount,
  titleId,
  pending,
}: UsersTableContentProps) {
  return (
    <section
      className="overflow-x-auto"
      aria-labelledby={titleId}
      tabIndex={0}
      aria-busy={pending}
    >
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{users_title()}</caption>
        <UsersTableHeader groups={headerGroups} />
        <tbody>
          {rows.map((row) => (
            <UsersTableRow key={row.id} row={row} />
          ))}
          {rows.length === 0 && <UsersTableEmpty columnCount={columnCount} />}
        </tbody>
      </table>
    </section>
  )
}
