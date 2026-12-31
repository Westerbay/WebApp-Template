import { AuthNavigation } from "../shared/components/auth-navigation"
import { Link } from "@tanstack/react-router"
import {
  sign_in_title,
  auth_description,
  forgot_password,
  sign_up,
  resend_verification,
} from "@workspace/i18n/messages"
import { AuthPanel } from "../shared/components/auth-panel"
import { SignInForm } from "./components/sign-in-form"
import type { ComponentProps } from "react"

interface SignInViewProps {
  form: ComponentProps<typeof SignInForm>
}

export function SignInView({ form }: SignInViewProps) {
  return (
    <AuthPanel title={sign_in_title()} description={auth_description()}>
      <SignInForm {...form} />
      <AuthNavigation>
        <Link to="/forgot-password">{forgot_password()}</Link>
        <Link to="/sign-up">{sign_up()}</Link>
        <Link to="/verify-email">{resend_verification()}</Link>
      </AuthNavigation>
    </AuthPanel>
  )
}
