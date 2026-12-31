import { authClient } from "@/lib/auth/auth-client"
import { useSignOut } from "./use-sign-out"

export function useSessionActions() {
  const session = authClient.useSession()
  const { signOut, pending } = useSignOut()
  return {
    signedIn: Boolean(session.data?.user.emailVerified),
    signOut,
    pending,
  }
}
