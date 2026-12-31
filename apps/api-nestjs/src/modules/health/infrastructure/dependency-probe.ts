import type { ReadinessProbe } from "../application/ports/readiness-probe.port.js"

export function createDependencyProbe(
  databaseReady: ReadinessProbe,
  valkey?: { ready: ReadinessProbe }
): ReadinessProbe {
  return async () => {
    await Promise.all([databaseReady(), valkey?.ready()])
  }
}
