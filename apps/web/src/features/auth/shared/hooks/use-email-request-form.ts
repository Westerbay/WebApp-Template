import { useMutation } from "@tanstack/react-query"
import {
  resend_verification,
  send_reset,
  email_request_received,
} from "@workspace/i18n/messages"
import { useAuthForm } from "./use-auth-form"
import { emailRequestMutationOptions } from "../mutations/email-request.mutation"
import { emailSchema } from "../schemas/credentials.schema"
import type { EmailFormValues } from "../schemas/credentials.schema"

const EMAIL_REQUEST_DEFAULT_VALUES: EmailFormValues = { email: "" }

export function useEmailRequestForm(kind: "verification" | "reset") {
  const mutation = useMutation(emailRequestMutationOptions(kind))
  const form = useAuthForm({
    defaultValues: EMAIL_REQUEST_DEFAULT_VALUES,
    schema: emailSchema,
    submit: mutation.mutateAsync,
  })
  const received = mutation.isSuccess && !mutation.data.error
  return {
    ...form,
    submitLabel: kind === "verification" ? resend_verification() : send_reset(),
    confirmation: received ? email_request_received() : undefined,
  }
}
