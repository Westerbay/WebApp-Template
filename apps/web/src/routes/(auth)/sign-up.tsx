import { createFileRoute } from "@tanstack/react-router"
import { sign_up_title, sign_up_description } from "@workspace/i18n/messages"
import { SignUpContainer } from "@/features/auth/sign-up/sign-up.container"
import { privateHead } from "@/lib/seo/private-head"

export const Route = createFileRoute("/(auth)/sign-up")({
  head: () => privateHead(sign_up_title(), sign_up_description()),
  component: SignUpContainer,
})
