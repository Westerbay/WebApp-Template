import { useSignUpForm } from "./hooks/use-sign-up-form"
import { SignUpView } from "./sign-up.view"

export function SignUpContainer() {
  const form = useSignUpForm()
  return <SignUpView form={form} />
}
