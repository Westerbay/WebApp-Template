import { z } from "zod"
import {
  invalid_email,
  password_min_length,
  password_max_length,
} from "@workspace/i18n/messages"
import { authPasswordConstraints } from "@workspace/contracts/auth/constraints"

export const emailSchema = z.object({ email: z.email(invalid_email()) })
export const passwordSchema = z
  .string()
  .min(
    authPasswordConstraints.minLength,
    password_min_length({ min: authPasswordConstraints.minLength })
  )
  .max(
    authPasswordConstraints.maxLength,
    password_max_length({ max: authPasswordConstraints.maxLength })
  )

export const credentialsSchema = emailSchema.extend({
  password: passwordSchema,
})
export type EmailFormValues = z.input<typeof emailSchema>
export type Credentials = z.input<typeof credentialsSchema>
