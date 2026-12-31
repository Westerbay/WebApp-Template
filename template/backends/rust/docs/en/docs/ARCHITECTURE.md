# Architecture

## Rust API

This modular monolith uses a single crate. `main.rs` delegates to `cli/`.
`bootstrap/mod.rs` acquires resources, `bootstrap/app.rs` assembles the routers
and `bootstrap/server.rs` owns the HTTP lifecycle. Keep configuration in `config/`
and compose endpoint documents in `openapi/`.

Each `modules/<feature>/mod.rs` exposes a narrow entry point. Register new routes
and their quota policy in `presentation/`. Keep controllers, Axum extractors,
response mapping and Utoipa DTOs there. Use `contracts/` for shared wire DTOs.
Register the feature router in `bootstrap/app.rs` and its API document in
`openapi/mod.rs`. Modules do not import siblings.

- `shared/domain/` owns the verified email rule used by identity and users.
  Add module-specific rules under that module's `domain/` when needed.
- `application/use_cases/` owns one operation per file. Define required I/O
  capabilities in `application/ports.rs`. Implement them in `infrastructure.rs`
  and supply them when assembling the module.
- `shared/presentation/` owns HTTP setup, session conversion and quota middleware.
  Peer normalization and CORS run before feature policies. Preflight, health and
  OpenAPI routes stay outside application quotas. Logs use matched routes.

The Better Auth extractor rejects missing sessions (401). `get_current_user`
and `list_users` reject unverified email (403). `list_users` validates a bounded
query (400) and calls `UsersReader` only after authorization. `SeaOrmUsersReader`
performs parameterized, case-insensitive literal search and stable ID ordering.
It reads an extra row to indicate whether another page exists. The use case builds
the cursor. A failed read or incomplete profile stays a server error (500).
`check_readiness` maps through the HTTP handler to 503 on timeout or database
failure. Keep status codes and provider details outside application decisions.

`cargo test --locked --test architecture` compiles domain and application modules
in isolation with the standard library. The test catches dependencies on Axum,
SeaORM, concrete adapters and other features. Test policies and use cases without
a database, then exercise the adapters and public API through the integration suite.

`shared/infrastructure/auth` composes automatic verification mail, blocks unverified
signin before session creation and returns opaque success for duplicate signup.
Its verification adapter checks strict expiry and trusted redirects. Exact-byte
Argon2 uses HIBP for new passwords in staging/production; signin is independent
of HIBP. Failed reset validation consumes the link. Shared PostgreSQL quota
admission is atomic and fails closed. Socket peers identify clients; forwarded
IP headers are ignored, so clients of a reverse proxy share its quota.

`shared/infrastructure/database` owns SeaORM entities and the SQLx migration runner;
`migrations/` owns immutable PostgreSQL schema versions. Startup only checks
history; the explicit migration command applies SQL. SQLite initialization is
reserved for disposable tests. Shutdown drains mail and closes the database.

The frontend consumes cookies through Better Auth's SDK and application DTOs
through OpenAPI. `pnpm api:generate` exports Utoipa, generates HTTP types with
openapi-typescript and response validators with Orval targeting Zod 4, without
a database or SMTP connection. `lib/api/contracts.ts` exposes these validators
and derived identity types. Identity and users queries parse successful responses
before caching them in TanStack Query; HTTP errors retain their existing handling.
`openapi-fetch` remains the typed client. Form validation stays with its feature.

`packages/contracts` owns shared frontend constraints and pagination types,
`packages/i18n` owns copy/public paths, and `packages/ui` owns primitives. Web
never imports server implementations. Upstream auth OpenAPI remains only a route
inventory at the pinned revision, separate from the SDK's auth types.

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

## Cohesive source modules

Extract responsibilities within their existing feature or infrastructure owner.
Use named folders for cohesive modules and keep public entry points stable.
Size checks complement dependency boundaries: `pnpm size:check` warns above
300 source lines per file and rejects files above 500. Shared policy lives in
`packages/config/source-size.mjs`; any exception must be bounded and justified.
