import { mutationOptions } from "@tanstack/react-query"
import { getLocalizedCallbackUrl } from "@workspace/i18n/routing"
import { authClient } from "@/lib/auth/auth-client"
import { authMutationDefaults } from "./identity-mutation"
import type { EmailFormValues } from "../schemas/credentials.schema"

export function emailRequestMutationOptions(kind: "verification" | "reset") {
  const requestEmail = async (value: EmailFormValues) => {
    if (kind === "verification") {
      return authClient.sendVerificationEmail({
        ...value,
        callbackURL: getLocalizedCallbackUrl(
          "/email-verified",
          window.location.origin
        ),
      })
    }
    return authClient.requestPasswordReset({
      ...value,
      redirectTo: getLocalizedCallbackUrl(
        "/reset-password",
        window.location.origin
      ),
    })
  }
  return mutationOptions({
    mutationFn: requestEmail,
    ...authMutationDefaults,
  })
}
