import { authClient } from "@/lib/auth/auth-client"
import { identityMutationOptions } from "../../shared/mutations/identity-mutation"
import type { QueryClient } from "@tanstack/react-query"

export function signOutMutationOptions(queryClient: QueryClient) {
  return identityMutationOptions(queryClient, () => authClient.signOut())
}
