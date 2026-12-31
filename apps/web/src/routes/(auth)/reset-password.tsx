import { createFileRoute } from "@tanstack/react-router"
import { reset_title, reset_description } from "@workspace/i18n/messages"
import { ResetPasswordContainer } from "@/features/auth/password-reset/reset-password.container"
import { ResetPasswordView } from "@/features/auth/password-reset/reset-password.view"
import { tokenSearchSchema } from "@/features/auth/shared/schemas/token-search.schema"
import { privateHead } from "@/lib/seo/private-head"

export const Route = createFileRoute("/(auth)/reset-password")({
  validateSearch: tokenSearchSchema,
  head: () => privateHead(reset_title(), reset_description()),
  component: ResetPasswordRoute,
})

function ResetPasswordRoute() {
  const { token, error } = Route.useSearch()
  if (!token || error) return <ResetPasswordView form={null} />
  return <ResetPasswordContainer token={token} />
}
