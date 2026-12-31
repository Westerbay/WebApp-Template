import { createFileRoute } from "@tanstack/react-router"
import {
  verification_title,
  verification_description,
} from "@workspace/i18n/messages"
import { EmailRequestContainer } from "@/features/auth/shared/email-request.container"
import { privateHead } from "@/lib/seo/private-head"

export const Route = createFileRoute("/(auth)/verify-email")({
  head: () => privateHead(verification_title(), verification_description()),
  component: EmailRequestRoute,
})

function EmailRequestRoute() {
  return <EmailRequestContainer kind="verification" />
}
