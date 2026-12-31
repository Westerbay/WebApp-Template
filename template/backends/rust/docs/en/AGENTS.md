# Agent instructions

Read `docs/CONTEXT.md` and relevant documents first. Inspect Git status and preserve
existing changes. Search contracts and consumers before adding shared code.

`apps/api` owns Rust runtime, auth, SeaORM entities and versioned SQLx migrations.
`apps/web` never imports server implementations. `packages/contracts` owns shared
frontend constraints and pagination types; HTTP DTOs and generated Zod validators
originate in Rust OpenAPI. `packages/ui`
contains reusable primitives. Keep business rules with their owner.

Never read or edit real environment files, secrets or credentials. Never migrate,
reset or seed a remote or unverified/shared database. Do not commit, push or deploy
without explicit authorization. Do not change applied migration files; add a new
version. The API must never apply migrations automatically during startup.

Run proportionate checks, inspect the final diff, and update relevant documentation.
Use `pnpm check`, `pnpm test:integration` and `pnpm test:e2e` for auth changes.
Integration fixtures use isolated Docker resources. Follow `docs/DESIGN.md` for UI.

## Module boundaries

Keep each API module independent. Put access rules and typed business errors in
`domain/`, one use case per operation and its ports in `application/`, concrete
I/O in `infrastructure.rs` and HTTP validation, serialization and error mapping
in `presentation/`. Wire adapters at module registration and in `bootstrap/`.
Use `shared/` for policies or tools with multiple owners. Keep dependency failures
distinct from access errors and never expose their causes in a public DTO.

In `apps/web/src` compose features in `app/` and declare routes in `routes/`.
Keep workflows in `features/<name>/`, pure functions in local `lib/`, React state
and handlers in `hooks/`, reads in `queries/` and writes in `mutations/`. Connect
hooks in containers. Pass typed props to views. Define one component per TSX file,
including `packages/ui`, and preserve the package's public exports.

Run `pnpm project:check` after moving code and exercise the old public boundary.
Protect failure paths, access checks and cache invalidation with behavioral tests.

In the crate, use `application/use_cases/` and `application/ports.rs`.
Run `cargo test --locked --test architecture` from `apps/api` to verify the inner
dependencies. Keep shared HTTP DTOs in `contracts/` and assemble routes in
`bootstrap/app.rs`.

Run `pnpm size:check` for source extractions. More than 300 source lines per file
warns; more than 500 fails. ESLint warns above 50 source lines per function.
Generated output is excluded. Keep exceptions bounded and justified in
`packages/config/source-size.mjs`. Extract by responsibility within its owner,
using named folders for cohesive modules rather than mechanical fragments.
