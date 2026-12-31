import { email_label, password_label, sign_in } from "@workspace/i18n/messages"
import { AuthForm } from "../../shared/components/auth-form"
import { AuthInput } from "../../shared/components/auth-input"
import type { AuthFormFields } from "../../shared/components/auth-form"

type SignInFormProps = AuthFormFields<"email" | "password">

export function SignInForm({ Field, formProps }: SignInFormProps) {
  return (
    <AuthForm {...formProps} submitLabel={sign_in()}>
      <Field name="email">
        {() => (
          <AuthInput label={email_label()} type="email" autoComplete="email" />
        )}
      </Field>
      <Field name="password">
        {() => (
          <AuthInput
            label={password_label()}
            type="password"
            autoComplete="current-password"
          />
        )}
      </Field>
    </AuthForm>
  )
}
