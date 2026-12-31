# Architecture

<!-- template-maintainers:start -->

`apps/api-nestjs` owns the NestJS backend; `apps/api-rust` owns the Rust crate.
They are alternative backends. The generator emits the selected backend as
`apps/api`, retaining the shared frontend and contracts. Rust-only generated
configuration and documentation live in `template/backends/rust`; validation of
the source template lives in `scripts/template-rust`. The root pnpm workspace
runs NestJS; the Rust crate is checked separately through Cargo/Docker.

Rust modules follow the same inward dependency direction. `bootstrap/app.rs`
assembles routers and `shared/presentation/http/` applies peer identity, CORS
and request logging. See the [generated Rust architecture](../template/backends/rust/docs/en/docs/ARCHITECTURE.md)
for the extension workflow.

<!-- template-maintainers:end -->

## Boundaries

```text
apps/web → packages/contracts, packages/ui, packages/i18n, generated API types
apps/api-nestjs → packages/contracts, packages/database, packages/email
packages/database → Drizzle ORM, PostgreSQL
packages/core → framework-independent ports
```

NestJS composes the API; Express mounts Better Auth under `/api/auth` before
Nest's JSON parser. Better Auth owns users, accounts and sessions. Nest protects
its controllers with a global session guard unless a route is public.
`packages/core` holds only technology-independent ports, currently
`EmailSender`. Contracts own boundary schemas; database owns persistence; UI
owns reusable primitives. Web never imports server modules.

`pnpm boundaries:check` enforces these dependency directions with
[dependency rules](../packages/config/dependency-cruiser.mjs), including
type imports, dynamic imports and resolved aliases. Core ports have no external
dependencies; contracts depend only on their own schemas and Zod; UI primitives
do not depend on business packages. Shared packages never import applications.

## API modules

The API is a modular monolith. Each `modules/<name>/` owns a capability.
`presentation` and `infrastructure` depend on `application`, which depends on
`domain`. Add a layer only when it has a responsibility.

1. Place an invariant or an access decision in `domain/`. The verified-session
   policy in `shared/domain/` serves both identity and users.
2. Implement one operation per `application/use-cases/` file. Define the smallest
   required I/O contract in `application/ports/`. Keep NestJS, Zod, Drizzle and
   provider types outside these layers.
3. Implement the port in `infrastructure/`. Translate storage records there.
   A read projection can return the requested fields directly.
4. Validate HTTP inputs and serialize public DTOs in `presentation/`. Register
   the operation with the feature's Nest module and supply concrete dependencies
   from `bootstrap/`. `openapi/` uses the same wiring with inert adapters.

For `GET /api/users`, `ListUsersUseCase` checks the caller before invoking
`UsersReader` and requests one extra row. The Drizzle adapter owns SQL ordering,
cursor comparison and literal pattern escaping. The use case builds the public
page. Changing the query should leave the controller and access rule intact.

`ResolveSessionUseCase` returns a verified profile for the guard and `/api/me`.
A missing session raises `SessionRequiredError` (401) and an unverified email
raises `EmailNotVerifiedError` (403). `CheckReadinessUseCase` wraps unavailable
dependencies and timeouts in `DependencyUnavailableError` (503). The HTTP filter
maps these failures to the existing envelope with a request ID. Keep causes
internal. Better Auth retains its own response format.

Modules stay independent. Keep cross-cutting infrastructure in `shared/` and
configuration in `config/`. Neither may import feature modules. Only composition
code assembles runtime services and OpenAPI.

## Web features

`apps/web/src/routes` declares URLs, search parameters, metadata and access
checks. The `(auth)` group adds no URL segment. `app/` owns layouts, route guards
and pages that compose features. The dashboard combines account details with the
users table. Its table remounts when the user ID changes.

Keep each workflow under `features/<name>/`. Sign-in, sign-up, password reset,
email verification and session actions share only auth-specific code through
`features/auth/shared/`. Compose features in the app or routes. A feature must
never import another feature or the application shell.

- Containers connect hooks to typed view props. Views and child components render
  those props and forward events. Keep one component per TSX file, including UI
  primitives. Import compound controls through their stable public exports.
- Hooks own subscriptions, form state, navigation and event handling. Move pure
  calculations into the feature's `lib/`. Generic hooks live in `src/hooks/`
  and clients, cache mechanisms and routing helpers in `src/lib/`.
- `queries/` owns reads and cache keys. `mutations/` owns writes and cache effects.
  Check Better Auth's `result.error` before clearing private queries. Successful
  identity changes clear the private cache before navigation.

## Request and identity flow

Zod validates Nest inputs and serializes responses. Nest errors use a stable
envelope and request ID; Better Auth keeps its own responses. OpenAPI is
generated from Nest controllers with inert providers and produces web client
types without a database or SMTP connection. Both API clients send session
cookies. The web reads the API URL through `lib/api/config.ts`.

Before data enters TanStack Query's cache, the identity and users queries parse
successful responses through `lib/api/contracts.ts`. In Nest projects this entry
point reuses `packages/contracts` schemas; Rust projects supply Orval-generated
Zod schemas from Rust OpenAPI. `openapi-fetch` remains the typed HTTP client.
HTTP failures retain their existing handling, including authentication redirects.

The Better Auth HTTP adapter derives telemetry route templates from configured
endpoint metadata using Better Auth's routing engine. It records only the matched
template on the request; logs and metrics share that template. Nest routes use
Express metadata automatically. Neither requires a parallel endpoint list.

Protected route entry makes a fresh `/api/me` check. Auth transitions cancel
and remove private queries while preserving public ones. The current-user
response exposes only ID, name, email and verification status. Internal
redirect targets are validated before navigation.

Better Auth checks new passwords against Have I Been Pwned in staging and
production; development and tests stay offline. Checker failures reject the
password write. A rejected or failed password reset consumes its link, so the
user must request another. Better Auth owns auth rate limits in PostgreSQL. Nest's default
quotas are process-local and use the socket peer; probes are exempt. Optional
Valkey shares Nest quotas across replicas. A failed enabled shared quota check
returns 503 rather than silently falling back to local counters.

## Sample users and pagination

`/api/users` requires a verified session. Its query schema bounds page size,
cursor and optional name/email search. Drizzle uses a unique ID order, the
matching cursor predicate and `limit + 1` rows. The shared page builder returns
`{ items, nextCursor }`. Search uses parameterized case-insensitive matching
and treats wildcard characters literally.

`useUsersSearch` debounces the filter and resets navigation when it changes.
`useUsersPagination` handles cached pages and retries through
`useCursorInfiniteQuery`. Query keys include the page size and applied search.
`useUsersTable` supplies the columns and TanStack Table row model to the view.
Cursor pagination provides neither a total count nor random page access.

## Localization and email

Paraglide compiles the active catalogs and localized public paths from
`packages/i18n`. Code identifiers and internal routes remain English. A
single-language project has no locale prefix; a multilingual project prefixes
every public route. TanStack Router rewrites URLs, while server middleware
isolates SSR locale state. API paths remain unchanged.

Links use internal paths; auth callbacks derive their public URL from the
current locale. The API accepts callback locale only from its configured web
origin and falls back to the base locale otherwise. Email renders localized
HTML/text. Development uses Mailpit; production requires explicit SMTP
configuration, and staging SMTP uses an exact recipient allowlist.

## Operations and optional integrations

Pino emits sanitized HTTP logs with request IDs. Readiness checks PostgreSQL
and enabled Valkey; shutdown drains email and closes resources. Migration and
seed CLIs reject remote or unverified database targets before connecting.

The process entry point installs shutdown signal handlers after `bootstrap/server.ts`
starts the API. Startup validates configuration before acquiring resources and
uses the same idempotent cleanup on failure as normal shutdown: stop HTTP, drain
email, close the metrics listener and registry, then Valkey and PostgreSQL.
Every remaining close is attempted if one fails; startup and cleanup errors
remain available together when both fail. Nest throws creation errors instead
of terminating the process before cleanup can run.

The optional observability stack sends sanitized JSON through Alloy to Loki and
exposes process/HTTP/email metrics on a separate, opt-in private HTTP
listener for Prometheus. A Blackbox probe checks readiness outside the API process.
Grafana provisions four dashboards; Prometheus evaluates starter alert rules.
Alloy embeds upstream PostgreSQL and Redis/Valkey exporters. Dependency collection
is read-only and independent of API processes; its failures do not affect requests. Service, environment and instance identity are indexed;
request and user identifiers never become metric/index labels.

SQL workload collection defaults to enabled in the observability stack. A separate
PostgreSQL exporter executes bounded aggregate queries using `pg_stat_statements(false)`,
scoped to its configured database and role. SQL text and query identifiers stay out
of telemetry. The platform installs/preloads the extension; application migrations
do not. Infrastructure collection needs no application observer or provider port.

A separate Docker collector forwards opted-in staging or production API containers
to externally managed Loki. The platform owns deployed storage, access, probes
and notification routing. See [OBSERVABILITY.md](OBSERVABILITY.md) for operations.

Valkey is enabled explicitly and holds only Nest rolling-window counters. It
does not store sessions or application data. Its local Compose service is
loopback-only and ephemeral; deployed access and availability belong to the
platform. See [DEVELOPMENT.md](DEVELOPMENT.md) for setup and validation commands.

## Cohesive source modules

Extract responsibilities within their existing feature or infrastructure owner.
Use named folders for cohesive modules and keep public entry points stable.
Size checks complement dependency boundaries: `pnpm size:check` warns above
300 source lines per file and rejects files above 500. Shared policy lives in
`packages/config/source-size.mjs`; any exception must be bounded and justified.
