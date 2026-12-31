# Dependency security patches

These patches are applied by the package manager and pinned in the lockfile.
Run `test:dependency-security` with this project's package manager after installation.
The regression tests fail on the original packages and pass on the patched copies.

## deepmerge 4.3.1

[GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4): reject `__proto__` when copying either input so an attacker cannot poison the returned object's prototype. Keep the existing arrays, symbols and custom merge API. No fixed upstream release was available on 2026-10-29. The source, CommonJS and browser bundles are patched.

## Maintenance

Version-only scanners, including Dependabot, may continue to report the original version. Do not dismiss an alert solely because a patch exists. Review its affected paths and tests, replace the patch with a compatible upstream release when available, and remove the matching regression-only direct dependency or alias when it is no longer needed. These checks do not establish what is deployed.

## Dependency and image updates

The workspace upgrades vulnerable direct and transitive packages and removes the
shadcn CLI from the runtime UI dependency tree. Only its previously imported CSS
is retained locally with its MIT attribution; the UI styles stay the same.
Nest-only security overrides are removed from generated Rust workspaces.

PostgreSQL and Grafana use the recipes documented in `infra/images/`. The Rust
release image retains glibc/OpenSSL and its non-root UID on a pinned Distroless
Debian 13 base. Test migrations and readiness with
`sh scripts/template-rust/image-check.sh` after building that image.

## Rust authentication dependencies

The [pinned Better Auth RS revision](https://github.com/galadrimteam/better-auth-rs/commit/b311f9721b493e5437157bae263816f365db2c1e)
moves to `jsonwebtoken` 12 and `yaml_serde`. SQLx 0.9 and SeaORM 2 also remove
the old `rsa` requirement from the optional MySQL driver in the lockfile.
The application continues to use PostgreSQL. The lockfile resolves only
[`rsa` 0.10.0](https://github.com/advisories/GHSA-c38w-74pg-36hr) and
`crypto-bigint` 0.7.x, and no longer includes `unsafe-libyaml`.

Run `cargo audit` against the committed Rust lockfile and `pnpm audit` from the
workspace root. RustSec flags [`chrono` as unmaintained](https://rustsec.org/advisories/RUSTSEC-2026-0543.html).
Better Auth RS and SeaORM use it transitively. Check both dependency trees when
a maintained replacement becomes available.

When returning to upstream, inspect `Cargo.lock` for optional dependencies as
well as the active tree. Run the authentication, migration, SDK and browser
checks before changing the pin.
