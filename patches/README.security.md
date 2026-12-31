# Dependency security fixes

Prefer compatible upstream releases. Keep the lockfile as the source of installed
versions and remove an override when its consumers resolve patched releases.

- The minimatch override upgrades consumers on majors 9 and 10 to 11.0.31.
  Keep older consumers on their compatible majors. Check both
  [minimatch](https://github.com/advisories/GHSA-p9q2-3w37-w9wr) and
  [its glob matcher](https://github.com/advisories/GHSA-69rp-mmxg-f33g).
- Orval and Redocly pin `js-yaml` 4.3.2. The patch override selects
  [4.3.3](https://github.com/advisories/GHSA-2xrw-5p2q-h55j) independently of
  the Swagger override on major 5.
- The email renderer uses `htmlparser2` 8, which requires `domutils` 3.
  Its override selects [4.1.2](https://github.com/advisories/GHSA-42h4-gpjh-8xhf).
  Verify HTML and plain-text emails on Node 24 when updating this chain.
- `eslint-plugin-import-x@4.18.1` includes the [upstream compatibility fix](https://github.com/un-ts/eslint-plugin-import-x/commit/72540485d12bea99039f30a636ace9ab8ce84ead) for minimatch 11.
  Its `no-internal-modules` rule now uses `Minimatch.match()` instead of the
  removed `makeRe()` export, so the scoped minimatch 10 override and backport
  are no longer needed. Existing lint checks exercise this consumer.
  The retired dependency-only backport tests have been removed; the remaining
  maintained patches keep their regression tests.

## Remaining local patches

- `deepmerge@4.3.1`: local guard rejecting `__proto__` keys on both merge inputs,
  based on [CVE-2026-93753](https://github.com/advisories/GHSA-gcqx-w48m-w2h4).
  The advisory lists no patched version and 4.3.1 remains the latest published release.
  This is a project-maintained mitigation, not an official upstream fix. Remove it
  after a compatible release passes the prototype-pollution and normal-merge tests.

## Validation and removal

Run the root `test:dependency-security` script after a full frozen installation.
It exercises the installed modules with synthetic inputs, checking both the
security boundary and normal behavior. Run the affected lint, typecheck and build
commands as well: a passing security regression alone does not prove compatibility.

Keep the remaining patch files in installation and Docker build contexts. Local
patches retain the original package version, so version-based advisories remain
visible; a proposed PR does not establish integration or deployment. Remove obsolete
patch files and manifest entries together with a package-manager-generated lockfile.
