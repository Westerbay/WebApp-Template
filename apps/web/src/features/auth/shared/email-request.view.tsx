import { AuthNavigation } from "./components/auth-navigation"
import { Link } from "@tanstack/react-router"
import { back_sign_in } from "@workspace/i18n/messages"
import { AuthPanel } from "./components/auth-panel"
import { EmailRequestForm } from "./components/email-request-form"
import type { ComponentProps } from "react"

interface EmailRequestViewProps {
  title: string
  description: string
  form: ComponentProps<typeof EmailRequestForm>
}

export function EmailRequestView({
  title,
  description,
  form,
}: EmailRequestViewProps) {
  return (
    <AuthPanel title={title} description={description}>
      <EmailRequestForm {...form} />
      <AuthNavigation>
        <Link to="/sign-in">{back_sign_in()}</Link>
      </AuthNavigation>
    </AuthPanel>
  )
}
