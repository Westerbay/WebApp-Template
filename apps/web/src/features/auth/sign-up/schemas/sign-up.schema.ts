import { z } from "zod"
import { name_length } from "@workspace/i18n/messages"
import { credentialsSchema } from "../../shared/schemas/credentials.schema"
import { authFormConstraints } from "./sign-up.constraints"

export const signUpSchema = credentialsSchema.extend({
  name: z
    .string()
    .trim()
    .min(
      authFormConstraints.userNameMinLength,
      name_length({ min: authFormConstraints.userNameMinLength })
    ),
})
export type SignUpFormValues = z.input<typeof signUpSchema>
