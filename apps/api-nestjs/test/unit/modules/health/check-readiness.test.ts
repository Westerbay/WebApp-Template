import { expect, it, vi } from "vitest"
import { CheckReadinessUseCase } from "../../../../src/modules/health/application/use-cases/check-readiness.use-case.js"
import { createDependencyProbe } from "../../../../src/modules/health/infrastructure/dependency-probe.js"
import { DependencyUnavailableError } from "../../../../src/shared/application/errors/dependency-unavailable.error.js"

it("checks enabled dependencies and preserves a probe failure for internal diagnostics", async () => {
  const failure = new Error("private connection detail")
  const database = vi.fn(async () => {})
  const valkey = {
    ready: async () => {
      throw failure
    },
  }
  const check = new CheckReadinessUseCase(
    createDependencyProbe(database, valkey),
    500
  )

  await expect(check.execute()).rejects.toMatchObject({
    constructor: DependencyUnavailableError,
    cause: failure,
  })
  expect(database).toHaveBeenCalledOnce()
})
