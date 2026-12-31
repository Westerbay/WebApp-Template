import { authPasswordConstraints } from "@workspace/contracts/auth/constraints"
import {
  password_max_length,
  password_min_length,
} from "@workspace/i18n/messages"

interface FieldDescriptionInput {
  inputId: string
  value: string
  isPassword: boolean
  showStrength: boolean
  errors: Array<{ message?: string } | undefined>
}

export function describeAuthField({
  inputId,
  value,
  isPassword,
  showStrength,
  errors,
}: FieldDescriptionInput) {
  const tooLong = isPassword && value.length > authPasswordConstraints.maxLength
  const fieldErrors = tooLong
    ? [
        {
          message: password_max_length({
            max: authPasswordConstraints.maxLength,
          }),
        },
      ]
    : errors
  const invalid = fieldErrors.some((error) => Boolean(error?.message))
  const errorId = inputId + "-error"
  const withStrength = isPassword && showStrength
  const help =
    withStrength && !invalid
      ? {
          id: inputId + "-help",
          text: password_min_length({ min: authPasswordConstraints.minLength }),
        }
      : undefined
  const strengthId =
    withStrength && value && !tooLong ? inputId + "-strength" : undefined
  const describedBy =
    [help?.id, strengthId, invalid && errorId].filter(Boolean).join(" ") ||
    undefined
  return { invalid, describedBy, help, strengthId, errorId, fieldErrors }
}
