import { flexRender } from "@tanstack/react-table"
import type { HeaderGroup } from "@tanstack/react-table"
import type { CurrentUser } from "@/lib/api/contracts"

interface UsersTableHeaderProps {
  groups: HeaderGroup<CurrentUser>[]
}

export function UsersTableHeader({ groups }: UsersTableHeaderProps) {
  return (
    <thead className="border-y bg-muted/50">
      {groups.map((group) => (
        <tr key={group.id}>
          {group.headers.map((header) => (
            <th key={header.id} scope="col" className="px-5 py-3 font-medium">
              {!header.isPlaceholder &&
                flexRender(header.column.columnDef.header, header.getContext())}
            </th>
          ))}
        </tr>
      ))}
    </thead>
  )
}
