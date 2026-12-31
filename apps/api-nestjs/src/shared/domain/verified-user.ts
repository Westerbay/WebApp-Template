import {
  EmailNotVerifiedError,
  SessionRequiredError,
} from "./errors/session-errors.js"

export type UserProfile = Readonly<{
  id: string
  name: string
  email: string
  emailVerified: boolean
}>

export type VerifiedUser = UserProfile & { readonly emailVerified: true }

export function requireVerifiedUser(
  user: UserProfile | undefined
): asserts user is VerifiedUser {
  if (!user) throw new SessionRequiredError()
  if (!user.emailVerified) throw new EmailNotVerifiedError()
}
