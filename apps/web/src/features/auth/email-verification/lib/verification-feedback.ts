import {
  verification_complete,
  verification_complete_description,
  invalid_link,
  resend_verification,
} from "@workspace/i18n/messages"

export function getVerificationFeedback(error?: string) {
  if (error)
    return { title: invalid_link(), description: resend_verification() }
  return {
    title: verification_complete(),
    description: verification_complete_description(),
  }
}
