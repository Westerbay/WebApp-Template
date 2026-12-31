import { users_empty } from "@workspace/i18n/messages"

export function UsersTableEmpty({ columnCount }: { columnCount: number }) {
  return (
    <tr>
      <td
        colSpan={columnCount}
        className="px-5 py-8 text-center text-muted-foreground"
      >
        {users_empty()}
      </td>
    </tr>
  )
}
