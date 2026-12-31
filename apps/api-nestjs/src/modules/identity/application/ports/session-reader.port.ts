import type { UserProfile } from "../../../../shared/domain/verified-user.js"

export type AuthSession = Readonly<{
  user: UserProfile
  session: Readonly<{ id: string }>
}>

export type SessionReader<TCredentials> = (
  credentials: TCredentials
) => Promise<AuthSession | null>
