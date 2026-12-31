import { z } from "zod"
import { authSearchConstraints } from "./search.constraints"

export const tokenSearchSchema = z.object({
  token: z
    .string()
    .max(authSearchConstraints.tokenMaxLength)
    .optional()
    .catch(undefined),
  error: z.string().optional().catch(undefined),
})
