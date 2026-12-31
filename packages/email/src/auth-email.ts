import { createElement } from "react"
import { AuthEmailDocument } from "./auth-email-document.js"
import { authTokenConstraints } from "@workspace/contracts/auth/constraints"
import { renderToStaticMarkup } from "react-dom/server"
import { toPlainText } from "@react-email/render"
import {
  email_verify_subject,
  email_verify_body,
  email_verify_action,
  email_reset_subject,
  email_reset_body,
  email_reset_action,
  email_expiry,
  email_fallback,
} from "@workspace/i18n/messages"
import type { Locale } from "@workspace/i18n/runtime"
import type { EmailMessage } from "@workspace/core/email"

export interface AuthEmailInput {
  kind: "verification" | "reset"
  to: string
  url: string
  locale: Locale
}

export async function renderAuthEmail(
  input: AuthEmailInput
): Promise<EmailMessage> {
  const locale = { locale: input.locale }
  const isReset = input.kind === "reset"
  const hours = isReset
    ? authTokenConstraints.resetPasswordExpiresInHours
    : authTokenConstraints.emailVerificationExpiresInHours
  const subject = isReset
    ? email_reset_subject({}, locale)
    : email_verify_subject({}, locale)
  const document = createElement(AuthEmailDocument, {
    locale: input.locale,
    url: input.url,
    subject,
    body: isReset
      ? email_reset_body({}, locale)
      : email_verify_body({}, locale),
    action: isReset
      ? email_reset_action({}, locale)
      : email_verify_action({}, locale),
    expiry: email_expiry({ hours }, locale),
    fallback: email_fallback({}, locale),
  })
  const html = "<!doctype html>" + renderToStaticMarkup(document)
  return { to: input.to, subject, html, text: toPlainText(html) }
}
