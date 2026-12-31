import { useId, useMemo } from "react"
import { useFieldContext } from "../form-context"
import { describeAuthField } from "../lib/field-description"
import {
  getPasswordStrength,
  describePasswordStrength,
} from "../lib/password-strength"
import type { ChangeEvent, HTMLInputTypeAttribute } from "react"

export interface AuthInputProps {
  label: string
  type?: HTMLInputTypeAttribute
  autoComplete: string
  showStrength?: boolean
}

export function useAuthField({
  type = "text",
  autoComplete,
  showStrength = false,
}: AuthInputProps) {
  const field = useFieldContext<string>()
  const value = field.state.value
  const inputId = useId()
  const isPassword = type === "password"
  const { help, strengthId, errorId, fieldErrors, invalid, describedBy } =
    describeAuthField({
      inputId,
      value,
      isPassword,
      showStrength,
      errors: field.state.meta.errors,
    })
  const score = useMemo(
    () => (strengthId ? getPasswordStrength(value) : undefined),
    [strengthId, value]
  )
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    field.handleChange(event.target.value)
  }
  return {
    input: {
      id: inputId,
      name: field.name,
      autoComplete,
      value,
      onChange,
      onBlur: field.handleBlur,
      "aria-invalid": invalid,
      "aria-describedby": describedBy,
    },
    type,
    isPassword,
    help,
    strength:
      strengthId && score !== undefined
        ? { id: strengthId, score, label: describePasswordStrength(score) }
        : undefined,
    errorId,
    fieldErrors,
  }
}
