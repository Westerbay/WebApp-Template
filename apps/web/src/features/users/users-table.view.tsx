import { users_title, users_description } from "@workspace/i18n/messages"
import { UsersSearch } from "./components/users-search"
import { UsersTableContent } from "./components/users-table-content"
import { UsersTableError } from "./components/users-table-error"
import { UsersTableLoading } from "./components/users-table-loading"
import { UsersTablePagination } from "./components/users-table-pagination"
import type { ComponentProps } from "react"

interface UsersTableViewProps {
  titleId: string
  search: Omit<ComponentProps<typeof UsersSearch>, "titleId">
  content: Omit<ComponentProps<typeof UsersTableContent>, "titleId"> | null
  error: ComponentProps<typeof UsersTableError> | null
  pagination: ComponentProps<typeof UsersTablePagination> | null
  isLoading: boolean
}

export function UsersTableView({
  titleId,
  search,
  content,
  error,
  pagination,
  isLoading,
}: UsersTableViewProps) {
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-xl border bg-card text-card-foreground shadow-sm"
    >
      <header className="space-y-2 p-5">
        <h2 id={titleId} className="text-xl font-semibold">
          {users_title()}
        </h2>
        <p className="text-sm text-muted-foreground">{users_description()}</p>
        <UsersSearch titleId={titleId} {...search} />
      </header>
      {isLoading && <UsersTableLoading />}
      {error && <UsersTableError {...error} />}
      {content && <UsersTableContent titleId={titleId} {...content} />}
      {pagination && <UsersTablePagination {...pagination} />}
    </section>
  )
}
