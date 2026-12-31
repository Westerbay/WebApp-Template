import { createFileRoute } from "@tanstack/react-router"
import { home_title, home_description } from "@workspace/i18n/messages"
import { privateHead } from "@/lib/seo/private-head"
import { requireSession } from "@/app/guards/require-session"
import { DashboardPage } from "@/app/pages/dashboard-page"

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: requireSession,
  head: () => privateHead(home_title(), home_description()),
  component: DashboardRoute,
})

function DashboardRoute() {
  const { currentUser } = Route.useRouteContext()
  return <DashboardPage currentUser={currentUser} />
}
