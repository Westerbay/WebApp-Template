import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { sign_in, sign_out } from "@workspace/i18n/messages"

interface SessionActionsViewProps {
  signedIn: boolean
  signOut: () => Promise<void>
  pending: boolean
}

export function SessionActionsView({
  signedIn,
  signOut,
  pending,
}: SessionActionsViewProps) {
  if (signedIn) {
    return (
      <Button variant="outline" onClick={signOut} disabled={pending}>
        {sign_out()}
      </Button>
    )
  }

  return (
    <Button variant="outline" asChild>
      <Link to="/sign-in">{sign_in()}</Link>
    </Button>
  )
}
