import {
  name_label,
  email_label,
  password_label,
  sign_up,
} from "@workspace/i18n/messages"
import { AuthForm } from "../../shared/components/auth-form"
import { AuthInput } from "../../shared/components/auth-input"
import type { AuthFormFields } from "../../shared/components/auth-form"

type SignUpFormProps = AuthFormFields<"name" | "email" | "password">

export function SignUpForm({ Field, formProps }: SignUpFormProps) {
  return (
    <AuthForm {...formProps} submitLabel={sign_up()}>
      <Field name="name">
        {() => <AuthInput label={name_label()} autoComplete="name" />}
      </Field>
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
            showStrength
            autoComplete="new-password"
          />
        )}
      </Field>
    </AuthForm>
  )
}
