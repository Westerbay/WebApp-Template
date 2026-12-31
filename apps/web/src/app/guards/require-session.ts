import { redirect } from "@tanstack/react-router"
import {
  AuthenticationRequiredError,
  loadCurrentUserForProtectedRoute,
} from "@/features/auth/session/queries/current-user.queries"
import type { RouterContext } from "@/router"

export async function requireSession({ context }: { context: RouterContext }) {
  try {
    return {
      currentUser: await loadCurrentUserForProtectedRoute(context.queryClient),
    }
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) {
      throw redirect({ to: "/sign-in", search: { redirect: "/" } })
    }
    throw error
  }
}
