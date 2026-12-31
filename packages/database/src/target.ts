export type DatabaseOperation = "migrate" | "seed"

export type VerifiedDatabaseTarget = Readonly<{
  databaseName: string
  databaseUrl: string
  environment: "development" | "test"
}>

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"])

function refusal(reason: string): never {
  throw new Error(`Refusing database operation: ${reason}`)
}

function parseLocalDatabaseUrl(rawUrl: string | undefined): URL {
  if (!rawUrl) refusal("DATABASE_URL is required")

  let target: URL
  try {
    target = new URL(rawUrl)
  } catch {
    refusal("DATABASE_URL must be a valid URL")
  }

  if (target.protocol !== "postgres:" && target.protocol !== "postgresql:") {
    refusal("only PostgreSQL targets are supported")
  }
  if (!LOOPBACK_HOSTS.has(target.hostname)) {
    refusal("the database host must be loopback")
  }
  return target
}

function expectedTarget(
  source: Record<string, string | undefined>,
  environment: VerifiedDatabaseTarget["environment"]
) {
  if (environment === "test") {
    return {
      databaseName: "webapp_template_auth_test",
      username: "webapp_template_auth_test",
      password: "isolated-fixture-only",
    }
  }
  return {
    databaseName: source.POSTGRES_DB ?? "webapp_template",
    username: source.POSTGRES_USER ?? "webapp_template",
    password: source.POSTGRES_PASSWORD ?? "webapp_template_dev",
    port: source.POSTGRES_PORT ?? "5433",
  }
}

export function verifyDatabaseTarget(
  source: Record<string, string | undefined>,
  operation: DatabaseOperation
): VerifiedDatabaseTarget {
  const environment = source.APP_ENV
  if (environment !== "development" && environment !== "test") {
    refusal("APP_ENV must be development or test")
  }

  const target = parseLocalDatabaseUrl(source.DATABASE_URL)
  const expected = expectedTarget(source, environment)
  if (decodeURIComponent(target.pathname.slice(1)) !== expected.databaseName) {
    refusal(`expected database ${expected.databaseName}`)
  }
  if (
    decodeURIComponent(target.username) !== expected.username ||
    decodeURIComponent(target.password) !== expected.password
  ) {
    refusal("expected local database credentials")
  }
  if (environment === "development" && target.port !== expected.port) {
    refusal(`development database port must be ${expected.port}`)
  }

  if (
    environment === "test" &&
    !source.DATABASE_TEST_OWNED?.startsWith("webapp-template-code004-test-")
  ) {
    refusal("an owned test run is required")
  }

  if (operation === "seed" && source.DATABASE_FIXTURE_MODE !== "enabled") {
    refusal("fixture mode enabled is required")
  }

  return {
    databaseName: expected.databaseName,
    databaseUrl: target.toString(),
    environment,
  }
}

export async function withVerifiedDatabaseTarget<T>(
  source: Record<string, string | undefined>,
  operation: DatabaseOperation,
  run: (target: VerifiedDatabaseTarget) => Promise<T>
): Promise<T> {
  const target = verifyDatabaseTarget(source, operation)
  return run(target)
}
