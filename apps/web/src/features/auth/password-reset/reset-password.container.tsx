import { useResetPasswordForm } from "./hooks/use-reset-password-form"
import { ResetPasswordView } from "./reset-password.view"

export function ResetPasswordContainer({ token }: { token: string }) {
  const form = useResetPasswordForm(token)
  return <ResetPasswordView form={form} />
}
