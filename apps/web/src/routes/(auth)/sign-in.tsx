import { createFileRoute } from "@tanstack/react-router"
import { sign_in_title, auth_description } from "@workspace/i18n/messages"
import { SignInContainer } from "@/features/auth/sign-in/sign-in.container"
import { privateHead } from "@/lib/seo/private-head"
import { signInSearchSchema } from "@/features/auth/sign-in/schemas/sign-in-search.schema"

export const Route = createFileRoute("/(auth)/sign-in")({
  validateSearch: signInSearchSchema,
  head: () => privateHead(sign_in_title(), auth_description()),
  component: SignInRoute,
})

function SignInRoute() {
  const { redirect } = Route.useSearch()
  return <SignInContainer redirect={redirect} />
}
