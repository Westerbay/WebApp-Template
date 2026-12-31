import { useSessionActions } from "./hooks/use-session-actions"
import { SessionActionsView } from "./session-actions.view"

export function SessionActions() {
  const actions = useSessionActions()
  return <SessionActionsView {...actions} />
}
