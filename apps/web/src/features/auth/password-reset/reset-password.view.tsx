import { AuthNavigation } from "../shared/components/auth-navigation"
import { Link } from "@tanstack/react-router"
import {
  reset_title,
  reset_description,
  invalid_link,
  send_reset,
  back_sign_in,
} from "@workspace/i18n/messages"
import { AuthPanel } from "../shared/components/auth-panel"
import { ResetPasswordForm } from "./components/reset-password-form"
import type { ComponentProps } from "react"

interface ResetPasswordViewProps {
  form: ComponentProps<typeof ResetPasswordForm> | null
}

export function ResetPasswordView({ form }: ResetPasswordViewProps) {
  return (
    <AuthPanel title={reset_title()} description={reset_description()}>
      {form ? (
        <ResetPasswordForm {...form} />
      ) : (
        <p role="alert">{invalid_link()}</p>
      )}
      <AuthNavigation>
        <Link to="/forgot-password">{send_reset()}</Link>
        <Link to="/sign-in">{back_sign_in()}</Link>
      </AuthNavigation>
    </AuthPanel>
  )
}
