import { getLocalizedCallbackUrl } from "@workspace/i18n/routing"
import { authClient } from "@/lib/auth/auth-client"
import { identityMutationOptions } from "../../shared/mutations/identity-mutation"
import type { SignUpFormValues } from "../schemas/sign-up.schema"
import type { QueryClient } from "@tanstack/react-query"

export function signUpMutationOptions(queryClient: QueryClient) {
  return identityMutationOptions(queryClient, (values: SignUpFormValues) =>
    authClient.signUp.email({
      ...values,
      callbackURL: getLocalizedCallbackUrl(
        "/email-verified",
        window.location.origin
      ),
    })
  )
}
