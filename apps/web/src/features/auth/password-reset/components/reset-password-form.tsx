import {
  new_password_label,
  confirm_password_label,
  reset_submit,
} from "@workspace/i18n/messages"
import { AuthForm } from "../../shared/components/auth-form"
import { AuthInput } from "../../shared/components/auth-input"
import type { AuthFormFields } from "../../shared/components/auth-form"

type ResetPasswordFormProps = AuthFormFields<"password" | "confirmPassword">

export function ResetPasswordForm({
  Field,
  formProps,
}: ResetPasswordFormProps) {
  return (
    <AuthForm {...formProps} submitLabel={reset_submit()}>
      <Field name="password">
        {() => (
          <AuthInput
            label={new_password_label()}
            showStrength
            type="password"
            autoComplete="new-password"
          />
        )}
      </Field>
      <Field name="confirmPassword">
        {() => (
          <AuthInput
            label={confirm_password_label()}
            type="password"
            autoComplete="new-password"
          />
        )}
      </Field>
    </AuthForm>
  )
}
