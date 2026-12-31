import type { ChangeEventHandler, FocusEventHandler } from "react"

export interface AuthTextInputProps {
  id: string
  name: string
  autoComplete: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  onBlur: FocusEventHandler<HTMLInputElement>
  "aria-invalid": boolean
  "aria-describedby"?: string
  className?: string
  disabled?: boolean
}
