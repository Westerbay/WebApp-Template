import { DependencyUnavailableError } from "../../../../shared/application/errors/dependency-unavailable.error.js"
import type { ReadinessProbe } from "../ports/readiness-probe.port.js"

export class CheckReadinessUseCase {
  constructor(
    private readonly probe: ReadinessProbe,
    private readonly timeoutMs: number
  ) {}

  async execute() {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        this.probe(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("READINESS_TIMEOUT")),
            this.timeoutMs
          )
        }),
      ])
    } catch (cause) {
      throw new DependencyUnavailableError("Readiness probe", cause)
    } finally {
      clearTimeout(timer)
    }
  }
}
