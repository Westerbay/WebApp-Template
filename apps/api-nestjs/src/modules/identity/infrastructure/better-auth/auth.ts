import { schema } from "@workspace/database"
import { authPasswordConstraints } from "@workspace/contracts/auth/constraints"
import projectConfig from "@workspace/config/project" with { type: "json" }
import { betterAuth } from "better-auth"
import { createAuthMiddleware, isAPIError } from "better-auth/api"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { haveIBeenPwned } from "better-auth/plugins"
import { getAuthEmailLocale } from "./email-locale.js"
import { createRateLimitStore } from "./rate-limit-store.js"
import { authConfig } from "./auth.config.js"
import type { BetterAuthOptions } from "better-auth"
import type { Database } from "@workspace/database"
import type { ApiEnv } from "../../../../config/env.js"
import type { AuthEmailDispatcher } from "../email/auth-email-dispatcher.js"

function rateLimit(db: Database) {
  const { windowSeconds, defaultMaxRequests, sensitiveMaxRequests } =
    authConfig.rateLimit
  const sensitive = { window: windowSeconds, max: sensitiveMaxRequests }
  return {
    enabled: true,
    storage: "database",
    customStorage: createRateLimitStore(db, windowSeconds),
    window: windowSeconds,
    max: defaultMaxRequests,
    customRules: {
      "/sign-in/email": { ...sensitive },
      "/sign-up/email": { ...sensitive },
      "/send-verification-email": { ...sensitive },
      "/request-password-reset": { ...sensitive },
      "/reset-password": { ...sensitive },
    },
  } satisfies BetterAuthOptions["rateLimit"]
}

function emailOptions(emails: AuthEmailDispatcher, webUrl: string) {
  return {
    emailVerification: {
      expiresIn: authConfig.emailVerificationExpiresInSeconds,
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      sendVerificationEmail: ({ user, url }, request) => {
        emails.enqueue({
          kind: "verification",
          to: user.email,
          url,
          locale: getAuthEmailLocale(url, webUrl),
          requestId: request?.headers.get("x-request-id") ?? undefined,
        })
        return Promise.resolve()
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: authPasswordConstraints.minLength,
      maxPasswordLength: authPasswordConstraints.maxLength,
      requireEmailVerification: true,
      autoSignIn: false,
      resetPasswordTokenExpiresIn:
        authConfig.resetPasswordTokenExpiresInSeconds,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }, request) => {
        emails.enqueue({
          kind: "reset",
          to: user.email,
          url,
          locale: getAuthEmailLocale(url, webUrl),
          requestId: request?.headers.get("x-request-id") ?? undefined,
        })
        return Promise.resolve()
      },
    },
  } satisfies Pick<BetterAuthOptions, "emailVerification" | "emailAndPassword">
}

export function createAuth(
  db: Database,
  env: ApiEnv,
  emails: AuthEmailDispatcher,
  reportProviderLog: (level: string) => void = () => undefined
) {
  return betterAuth({
    appName: projectConfig.name,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.WEB_URL],
    hooks: { after: consumeRejectedReset },
    plugins: [
      haveIBeenPwned({
        enabled: ["staging", "production"].includes(env.APP_ENV),
      }),
    ],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    logger: {
      log: (level) => {
        reportProviderLog(level)
      },
    },
    advanced: {
      disableOriginCheck: false,
      disableCSRFCheck: false,
      useSecureCookies: ["staging", "production"].includes(env.APP_ENV),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      ipAddress: { ipAddressHeaders: ["x-auth-client-ip"] },
    },
    session: {
      expiresIn: authConfig.session.expiresInSeconds,
      updateAge: authConfig.session.updateAgeSeconds,
    },
    rateLimit: rateLimit(db),
    ...emailOptions(emails, env.WEB_URL),
  })
}

// Better Auth now consumes the token after hashing. Keep reset links single-use
// when the password check rejects the password or its provider is unavailable.
const consumeRejectedReset = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/reset-password") return
  const result = ctx.context.returned
  if (!isAPIError(result)) return
  const rejected = result.body?.code === "PASSWORD_COMPROMISED"
  if (!rejected && result.status !== "INTERNAL_SERVER_ERROR") return

  const token: unknown = ctx.body?.token || ctx.query?.token
  if (typeof token === "string" && token.length > 0) {
    await ctx.context.internalAdapter.consumeVerificationValue(
      `reset-password:${token}`
    )
  }
})
