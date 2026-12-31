import { Spinner } from "@workspace/ui/components/spinner"
import { users_loading } from "@workspace/i18n/messages"

export function UsersTableLoading() {
  return (
    <p role="status" className="flex items-center gap-2 p-5">
      <Spinner />
      {users_loading()}
    </p>
  )
}
