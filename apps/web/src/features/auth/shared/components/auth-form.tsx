import { FieldError, FieldGroup } from "@workspace/ui/components/field"
import { AuthSubmitButton } from "./auth-submit-button"
import type { ComponentType, FormEventHandler, ReactNode } from "react"

interface AuthFormControls {
  hydrated: boolean
  pending: boolean
  serverError?: string
  onSubmit: FormEventHandler<HTMLFormElement>
}

export interface AuthFormFields<TName extends string> {
  Field: ComponentType<{ name: TName; children: () => ReactNode }>
  formProps: AuthFormControls
}

interface AuthFormProps extends AuthFormControls {
  children: ReactNode
  submitLabel: string
  confirmation?: string
}

export function AuthForm({
  children,
  hydrated,
  pending,
  onSubmit,
  serverError,
  confirmation,
  submitLabel,
}: AuthFormProps) {
  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <fieldset disabled={!hydrated} className="min-w-0">
        <FieldGroup>
          {children}
          {serverError && <FieldError role="alert">{serverError}</FieldError>}
          {confirmation && (
            <p role="status" className="text-sm text-muted-foreground">
              {confirmation}
            </p>
          )}
          <AuthSubmitButton pending={pending} label={submitLabel} />
        </FieldGroup>
      </fieldset>
    </form>
  )
}
