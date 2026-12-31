import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { PasswordStrength } from "./password-strength"
import { PasswordInput } from "./password-input"
import { useAuthField } from "../hooks/use-auth-field"
import type { AuthInputProps } from "../hooks/use-auth-field"

export function AuthInput(props: AuthInputProps) {
  const { input, type, isPassword, help, strength, errorId, fieldErrors } =
    useAuthField(props)

  return (
    <Field data-invalid={input["aria-invalid"]}>
      <FieldLabel htmlFor={input.id}>{props.label}</FieldLabel>
      {isPassword ? (
        <PasswordInput {...input} />
      ) : (
        <Input {...input} type={type} className="min-h-11" />
      )}
      {help && <FieldDescription id={help.id}>{help.text}</FieldDescription>}
      {strength && <PasswordStrength {...strength} />}
      <FieldError id={errorId} errors={fieldErrors} />
    </Field>
  )
}
