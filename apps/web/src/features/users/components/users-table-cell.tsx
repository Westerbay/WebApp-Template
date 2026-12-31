import { flexRender } from "@tanstack/react-table"
import type { Cell } from "@tanstack/react-table"
import type { CurrentUser } from "@/lib/api/contracts"

export function UsersTableCell({ cell }: { cell: Cell<CurrentUser, unknown> }) {
  return (
    <td className="px-5 py-3">
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </td>
  )
}
