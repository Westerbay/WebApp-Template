import { AuthNavigation } from "../shared/components/auth-navigation"
import { Link } from "@tanstack/react-router"
import {
  sign_up_title,
  sign_up_description,
  back_sign_in,
} from "@workspace/i18n/messages"
import { AuthPanel } from "../shared/components/auth-panel"
import { SignUpForm } from "./components/sign-up-form"
import type { ComponentProps } from "react"

interface SignUpViewProps {
  form: ComponentProps<typeof SignUpForm>
}

export function SignUpView({ form }: SignUpViewProps) {
  return (
    <AuthPanel title={sign_up_title()} description={sign_up_description()}>
      <SignUpForm {...form} />
      <AuthNavigation>
        <Link to="/sign-in">{back_sign_in()}</Link>
      </AuthNavigation>
    </AuthPanel>
  )
}
