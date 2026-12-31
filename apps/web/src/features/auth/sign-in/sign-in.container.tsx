import { useSignInForm } from "./hooks/use-sign-in-form"
import { SignInView } from "./sign-in.view"

export function SignInContainer({ redirect }: { redirect: string }) {
  const form = useSignInForm(redirect)
  return <SignInView form={form} />
}
