import type { AuthEmailInput } from "@workspace/email"

export interface EmailEvent {
  event: "email.accepted" | "email.failed" | "email.drain_timeout"
  kind?: AuthEmailInput["kind"]
  requestId?: string
  durationMs?: number
}
