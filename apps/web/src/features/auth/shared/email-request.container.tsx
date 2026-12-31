import {
  forgot_title,
  forgot_description,
  verification_title,
  verification_description,
} from "@workspace/i18n/messages"
import { useEmailRequestForm } from "./hooks/use-email-request-form"
import { EmailRequestView } from "./email-request.view"

interface EmailRequestContainerProps {
  kind: "verification" | "reset"
}

export function EmailRequestContainer({ kind }: EmailRequestContainerProps) {
  const form = useEmailRequestForm(kind)
  const panel =
    kind === "verification"
      ? { title: verification_title(), description: verification_description() }
      : { title: forgot_title(), description: forgot_description() }
  return <EmailRequestView {...panel} form={form} />
}
