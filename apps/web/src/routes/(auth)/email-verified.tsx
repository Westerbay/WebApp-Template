import { createFileRoute } from "@tanstack/react-router"
import {
  verification_complete,
  verification_complete_description,
} from "@workspace/i18n/messages"
import { EmailVerifiedView } from "@/features/auth/email-verification/email-verified.view"
import { getVerificationFeedback } from "@/features/auth/email-verification/lib/verification-feedback"
import { tokenSearchSchema } from "@/features/auth/shared/schemas/token-search.schema"
import { privateHead } from "@/lib/seo/private-head"

export const Route = createFileRoute("/(auth)/email-verified")({
  validateSearch: tokenSearchSchema,
  head: () =>
    privateHead(verification_complete(), verification_complete_description()),
  component: EmailVerifiedRoute,
})

function EmailVerifiedRoute() {
  const { error } = Route.useSearch()
  return <EmailVerifiedView {...getVerificationFeedback(error)} />
}
