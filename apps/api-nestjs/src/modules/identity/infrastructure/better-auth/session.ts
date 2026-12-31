import type {
  AuthSession,
  SessionReader,
} from "../../application/ports/session-reader.port.js"

interface SessionSource {
  getSession: (input: { headers: Headers }) => Promise<AuthSession | null>
}

export function createSessionReader(
  source: SessionSource
): SessionReader<Headers> {
  return async (headers) => {
    const session = await source.getSession({ headers })
    if (!session) return null
    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified,
      },
      session: { id: session.session.id },
    }
  }
}
