export class DependencyUnavailableError extends Error {
  constructor(dependency: string, cause: unknown) {
    super(`${dependency} unavailable`, { cause })
  }
}
