import { z } from "zod"
import { getSafeInternalRedirect } from "@/lib/auth/redirect"

export const signInSearchSchema = z.object({
  redirect: z
    .string()
    .optional()
    .catch(undefined)
    .transform(getSafeInternalRedirect),
})
