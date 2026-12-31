import { mutationOptions } from "@tanstack/react-query"
import { clearPrivateCache } from "@/lib/query/private-cache"
import type { QueryClient } from "@tanstack/react-query"

// Credentials should never be queued for a later retry or retained while inactive.
export const authMutationDefaults = {
  retry: false,
  gcTime: 0,
  networkMode: "always",
} as const

export function identityMutationOptions<
  TInput,
  TResult extends { error: unknown },
>(queryClient: QueryClient, write: (input: TInput) => Promise<TResult>) {
  return mutationOptions({
    ...authMutationDefaults,
    mutationFn: async (input: TInput) => {
      const result = await write(input)
      // Better Auth resolves provider failures as results.
      if (!result.error) await clearPrivateCache(queryClient)
      return result
    },
  })
}
