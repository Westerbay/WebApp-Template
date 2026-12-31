import { UsersTableCell } from "./users-table-cell"
import type { Row } from "@tanstack/react-table"
import type { CurrentUser } from "@/lib/api/contracts"

export function UsersTableRow({ row }: { row: Row<CurrentUser> }) {
  return (
    <tr className="border-b last:border-b-0">
      {row.getVisibleCells().map((cell) => (
        <UsersTableCell key={cell.id} cell={cell} />
      ))}
    </tr>
  )
}
