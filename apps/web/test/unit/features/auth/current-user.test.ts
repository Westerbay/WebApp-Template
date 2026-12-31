import { QueryClient } from "@tanstack/react-query"
import { httpStatus } from "@/lib/api/http-status"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ZodError } from "zod"
import {
  AuthenticationRequiredError,
  currentUserQueryOptions,
  loadCurrentUserForProtectedRoute,
} from "@/features/auth/session/queries/current-user.queries"

const { getCurrentUser } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
}))

vi.mock("@/lib/api/client", () => ({
  apiClient: { GET: getCurrentUser },
}))

let queryClient: QueryClient

beforeEach(() => {
  queryClient = new QueryClient()
})

afterEach(() => {
  queryClient.clear()
  getCurrentUser.mockReset()
})

describe("current user response validation", () => {
  it("accepts a valid identity with additive server fields and forwards cancellation", async () => {
    const identity = {
      id: "user",
      name: "Alice",
      email: "alice@example.test",
      emailVerified: true,
    }
    getCurrentUser.mockResolvedValue({
      response: new Response(),
      data: { ...identity, newServerField: "additional" },
    })
    await expect(
      queryClient.fetchQuery(currentUserQueryOptions)
    ).resolves.toEqual(identity)
    expect(getCurrentUser).toHaveBeenCalledWith("/api/me", {
      signal: expect.any(AbortSignal),
    })
  })

  it("rejects an invalid successful identity response before caching it", async () => {
    getCurrentUser.mockResolvedValue({
      response: new Response(),
      data: {
        id: "user",
        name: "Alice",
        email: "alice@example.test",
        emailVerified: "true",
      },
    })

    await expect(
      queryClient.fetchQuery(currentUserQueryOptions)
    ).rejects.toBeInstanceOf(ZodError)
    expect(
      queryClient.getQueryData(currentUserQueryOptions.queryKey)
    ).toBeUndefined()
  })
})

describe("protected route identity checks", () => {
  it("checks a fresh cached identity with the API before entering a protected route", async () => {
    queryClient.setQueryData(currentUserQueryOptions.queryKey, {
      id: "revoked-user",
      name: "Revoked user",
      email: "revoked@example.test",
      emailVerified: true,
    })
    getCurrentUser.mockResolvedValue({
      response: new Response(null, { status: httpStatus.unauthorized }),
    })

    await expect(
      loadCurrentUserForProtectedRoute(queryClient)
    ).rejects.toBeInstanceOf(AuthenticationRequiredError)

    expect(getCurrentUser).toHaveBeenCalledOnce()
  })

  it("preserves forbidden-session handling before response validation", async () => {
    getCurrentUser.mockResolvedValue({
      response: new Response(null, { status: httpStatus.forbidden }),
      data: { error: "unverified" },
    })
    await expect(
      loadCurrentUserForProtectedRoute(queryClient)
    ).rejects.toBeInstanceOf(AuthenticationRequiredError)
  })
})
