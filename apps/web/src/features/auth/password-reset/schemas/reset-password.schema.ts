import { z } from "zod"
import { password_mismatch } from "@workspace/i18n/messages"
import { passwordSchema } from "../../shared/schemas/credentials.schema"

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: password_mismatch(),
  })

export type ResetPasswordFormValues = z.input<typeof resetPasswordSchema>
