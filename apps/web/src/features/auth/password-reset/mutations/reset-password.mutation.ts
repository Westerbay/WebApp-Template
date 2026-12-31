import { authClient } from "@/lib/auth/auth-client"
import { identityMutationOptions } from "../../shared/mutations/identity-mutation"
import type { QueryClient } from "@tanstack/react-query"

interface ResetPasswordInput {
  token: string
  newPassword: string
}

export function resetPasswordMutationOptions(queryClient: QueryClient) {
  return identityMutationOptions(queryClient, (input: ResetPasswordInput) =>
    authClient.resetPassword(input)
  )
}
