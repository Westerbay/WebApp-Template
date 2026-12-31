import { createFileRoute } from "@tanstack/react-router"
import { forgot_title, forgot_description } from "@workspace/i18n/messages"
import { EmailRequestContainer } from "@/features/auth/shared/email-request.container"
import { privateHead } from "@/lib/seo/private-head"

export const Route = createFileRoute("/(auth)/forgot-password")({
  head: () => privateHead(forgot_title(), forgot_description()),
  component: EmailRequestRoute,
})

function EmailRequestRoute() {
  return <EmailRequestContainer kind="reset" />
}
