import { email_label } from "@workspace/i18n/messages"
import { AuthForm } from "./auth-form"
import { AuthInput } from "./auth-input"
import type { AuthFormFields } from "./auth-form"

interface EmailRequestFormProps extends AuthFormFields<"email"> {
  submitLabel: string
  confirmation?: string
}

export function EmailRequestForm({
  Field,
  formProps,
  submitLabel,
  confirmation,
}: EmailRequestFormProps) {
  return (
    <AuthForm
      {...formProps}
      submitLabel={submitLabel}
      confirmation={confirmation}
    >
      <Field name="email">
        {() => (
          <AuthInput label={email_label()} type="email" autoComplete="email" />
        )}
      </Field>
    </AuthForm>
  )
}
