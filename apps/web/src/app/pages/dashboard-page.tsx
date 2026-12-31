import { AccountSummary } from "@/features/auth/session/components/account-summary"
import { UsersTableContainer } from "@/features/users/users-table.container"
import type { CurrentUser } from "@/lib/api/contracts"

interface DashboardPageProps {
  currentUser: CurrentUser
}

export function DashboardPage({ currentUser }: DashboardPageProps) {
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-10">
      <AccountSummary user={currentUser} />
      <UsersTableContainer key={currentUser.id} />
    </section>
  )
}
