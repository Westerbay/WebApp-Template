# Development

Use Node 24.22.1, pnpm 12.11.2, Rust 1.94.1 with Clippy/rustfmt, OpenSSL development headers,
a C toolchain and Docker. Copy `.env.example` yourself and replace the placeholder
secret before `pnpm run setup`. Setup starts local PostgreSQL/Mailpit and runs the
explicit local migration command; it requires `APP_ENV=development` and
`DATABASE_FIXTURE_MODE=enabled`. It never seeds users. Use a fresh database for
this Rust application, separate from an existing Nest database.

`pnpm dev` generates translations before starting Vite and the translation
watcher. If generation fails, Vite does not start. Later catalog edits are
regenerated automatically. pnpm remains the common entry point for frontend
and Rust development commands.

Stop development processes before running `pnpm clean:rust` to remove compiled
Rust artifacts from `apps/api/target`. The next Rust build recompiles them;
sources, Cargo downloads and database volumes are preserved. `pnpm store prune`
separately removes unused packages from pnpm's shared store.

```sh
pnpm check
pnpm test:integration
sh scripts/rust/runtime-check.sh
pnpm --filter web exec playwright install chromium
pnpm test:e2e
pnpm api:generate
pnpm docker:build
```

`pnpm check` covers formatting, Clippy, type checking, unit/auth tests, contract
drift, documentation, boundaries and builds. Integration tests use isolated
SQLite/PostgreSQL/Mailpit fixtures; the runtime smoke test exercises the normal
configuration path, explicit/repeated migrations, readiness and restart.
`pnpm test:e2e` builds the frontend with the isolated Rust API's URL and serves
it on loopback with `vite preview`. Chromium and the SDK use the same API with
versioned migrations and runtime configuration. Artifacts go beneath `output/`.
No test reads a real environment file or uses production SMTP/HIBP credentials.
Development/tests stay offline for HIBP; its HTTP adapter uses a loopback fixture.

`pnpm boundaries:check` builds shared packages through Turbo before checking
TypeScript imports.
`pnpm project:check` also checks TSX components using the TypeScript AST.
Pass data and actions into views and components through props. The checks reject
direct `fetch` calls and imports of HTTP clients or feature queries from those
files. `pnpm tooling:test` exercises the TSX rules.

From `apps/api`, `cargo test --locked --test architecture` compiles the inner
modules in isolation without Axum, SeaORM or a server. It runs in `pnpm check`.

The template ships one initial migration, `202610190001_initial.sql`, for identity
and shared quotas. Its consolidated checksum replaces the earlier prototype history;
use a fresh disposable local database if you had applied that history. No automatic
reset or history adoption is performed.

For an application with retained data, add a new immutable timestamped SQL file in `apps/api/migrations/` and update
SeaORM entities together. `build.rs` tracks migration changes. SQLx records
versions/checksums, locks concurrent migrators and applies each PostgreSQL
migration transactionally. There is no reset or automatic down-migration command.
Run `pnpm db:migrate` only on an explicitly configured local fixture. A deployed
migration job uses the same reviewed image as the API:

```sh
webapp-api --migrate --target db.example.test:5432/application
webapp-api --check-migrations
```

For staging/production, `--target` must exactly match the configured hostname,
port and database. Remote migration is a deliberate deployment action requiring
operator approval, backup and target verification. The tool never logs the URL.
Normal startup refuses missing, pending, unknown or modified migration history.
It does not adopt an existing Nest/Drizzle schema or migrate password hashes.

The local `.env.example` intentionally uses localhost. Commands such as `pnpm dev`
and `pnpm run setup` load your root `.env` explicitly. Test defaults remain isolated
from the normal server configuration.

For deployment, copy [.env.production.example](../.env.production.example) to a
private `.env.production`, replace its placeholders, or inject the same values
through the deployment platform. Docker Compose loads the selected file and passes
values to the Rust process:

```sh
docker compose --env-file .env.production -f infra/compose/production.yml config --quiet
docker compose --env-file .env.production -f infra/compose/production.yml up -d
```

Run the explicit migration job before starting the server as described above.
The file is never copied into the image. `WEB_URL` and `BETTER_AUTH_URL` are public
origins; the loopback host-port binding is separate and intended for the ingress
proxy. Keep actual environment files and credentials out of Git.

Production config is supplied through process environment, not a bundled file:
`APP_ENV`, `DATABASE_URL` with exactly one `sslmode=verify-full`, persistent random
`BETTER_AUTH_SECRET`, HTTPS origins `BETTER_AUTH_URL` and `WEB_URL`, `EMAIL_MODE=smtp`,
`EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`.
Origins contain no path/query/credentials. Staging SMTP additionally requires
exact `EMAIL_ALLOWED_RECIPIENTS`. `SMTP_SECURE=true` uses implicit TLS;
`false` requires STARTTLS. Password checking cannot be disabled in these environments.
`API_HOST` defaults to loopback and `API_PORT` to 3001. Runtime reads no `.env` file;
only explicit development pnpm commands load one. Set `VITE_API_URL` for the frontend
build, using public API origin. Cookie auth requires a compatible same-site HTTPS
frontend/API deployment and credentialed requests.

`pnpm docker:build` creates a Rust-only, non-root runtime image; fixtures are not
enabled. Publish the image only after review. The example
[production Compose file](../infra/compose/production.yml) runs that image read-only,
with external PostgreSQL/SMTP, loopback ingress, health checks and graceful shutdown.
Run the migration job first. The platform supplies secrets, TLS termination,
certificates, backups, deployment ordering and external probes. Capture/memory
email modes are rejected in production. See [operations](OBSERVABILITY.md).

`pnpm api:generate` exports Rust OpenAPI and updates `apps/web/src/lib/api/schema.d.ts`
and `responses.zod.ts` using openapi-typescript and Orval. Commit these generated
files with DTO changes; `pnpm api:check` regenerates them temporarily and rejects
drift. Do not edit generated validators manually. Queries validate responses via
`apps/web/src/lib/api/contracts.ts` before caching them; form schemas remain local.
The Rust project omits the Nest-only shared HTTP schemas.

`pnpm api:generate` also synchronizes embedded email catalogs and Rust auth limits
from `packages/i18n` and `packages/contracts`; `pnpm api:check` detects drift.

Local Rust PostgreSQL uses its own Compose project/volume, database identity and
loopback port 5434, separate from the default Nest template. A non-empty schema
without the application migration ledger is rejected before any DDL. URL query
parameters are limited to canonical `sslmode`, `sslrootcert`, `sslcert`, `sslkey`,
`application_name` and `options`; target overrides and TLS aliases are rejected.

Docker fixture compilation uses `apps/api/target/fixture`, isolated from other
projects and the native build. Cargo downloads may share the temporary registry
cache; PostgreSQL/Mailpit containers remain unique to each test run.

## Package manager recovery

The project pins pnpm 12.11.2. In 12.4.1, pnpm's own setup could overwrite its
native executable when writing an alias that shared the same file through a
hard link. Every subsequent command could then recursively invoke `pnpm dlx`
before reaching any project script. Restoring only the binary while retaining
the affected version did not prevent recurrence. The
[12.11.2 implementation](https://github.com/pnpm/pnpm/blob/v12.11.2/pnpm/crates/cli/src/cli_args/setup.rs)
replaces aliases atomically instead.

If pnpm hangs before project output, stop it with Ctrl+C. From an updated
checkout using Node 24.22.1, run the following to repair Corepack's selection and
the standalone installation. With nvm, select Node first using `nvm use 24.22.1`.
npm and Corepack must be available on `PATH`.

```bash
node --version # v24.22.1
corepack install --global pnpm@12.11.2
corepack pnpm --version # 12.11.2
npx --yes --package=pnpm@12.11.2 pnpm self-update 12.11.2
corepack enable pnpm
hash -r # bash/zsh
pnpm --version # 12.11.2
pnpm run docs:check
```

The `npx` step runs a fresh pnpm without using the broken launcher. Do not use
`corepack pnpm self-update`: pnpm refuses self-update when launched by Corepack.
On macOS/Linux, `type -a pnpm` lists competing installations if the final version
check still fails. Do not delete Cargo caches or database volumes to repair pnpm.

Use `pnpm run setup` for the application's infrastructure and migrations;
`pnpm pm setup` configures the package manager itself. Keep the project pin,
engine minimum, lockfile, project checker and CI versions aligned when upgrading.

## HTML conformance

Install Java 17+ and Chromium, then run the same HTML check as CI:

```bash
pnpm --filter web exec playwright install chromium
pnpm test:html
```

The pinned Nu Html Checker validates the raw SSR responses and the hydrated
Chromium documents below for every configured locale. Email HTML comes from
the real renderer with synthetic recipients and links. No database, SMTP
server or real environment file is used. Unknown browser API requests are
blocked; the dashboard uses synthetic responses.

| Routes               | States                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Sign in and signup   | SSR and hydrated forms                                                                                   |
| Verification request | SSR and hydrated form                                                                                    |
| Verification result  | SSR and hydrated success or invalid-link result                                                          |
| Password request     | SSR and hydrated form; validation error and confirmation after client navigation                         |
| Password reset       | SSR and hydrated form or missing-token error                                                             |
| Dashboard            | Initial shell; table with rows, empty table, table API error, identity API error and signed-out redirect |
| Unknown route        | HTTP 404 response and hydrated result                                                                    |

The browser test checks its route inventory against the localization routing
configuration. Extend both when adding routes. Nest projects check verification
and reset emails through React server rendering; Rust projects use the Rust renderer.
Source-template validation checks both backends. CI also runs the command in
all six generated backend/locale archives.

Errors fail the command without message filters; warnings remain informational.
Generated HTML, browser traces and failures stay under ignored
`output/html-check/run-*/`. Screenshots and generated documents are not source
assets. This verifies HTML conformance, not Gmail/Outlook/Apple Mail compatibility.

## Source size and module organization

`pnpm size:check` warns above 300 source lines per file and fails above 500.
ESLint also warns above 50 source lines per JavaScript/TypeScript function.
Blank lines and comments do not count; strings and JSX content remain source.
Generated API types, validators and translations are excluded. The shared policy
and any bounded, justified exception belong in `packages/config/source-size.mjs`.
No exceptions are currently needed.

The file check runs through `pnpm project:check` and `pnpm check` in CI. It checks
maintained JavaScript, TypeScript, Rust and CSS, including scripts and tests.
It works in both Git checkouts and extracted project archives; the latter omit
Git metadata, so scanning excludes dependency, build and cache directories.

Treat size as a signal to review responsibility, not as proof of SRP. Keep
extractions with their owner and group cohesive implementations in named folders.
Preserve entry points, lifecycle and transaction boundaries; avoid numbered
fragments or flat collections of unrelated files.
