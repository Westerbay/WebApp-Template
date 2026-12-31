import { authClient } from "@/lib/auth/auth-client"
import { identityMutationOptions } from "../../shared/mutations/identity-mutation"
import type { Credentials } from "../../shared/schemas/credentials.schema"
import type { QueryClient } from "@tanstack/react-query"

export function signInMutationOptions(queryClient: QueryClient) {
  return identityMutationOptions(queryClient, (credentials: Credentials) =>
    authClient.signIn.email(credentials)
  )
}
