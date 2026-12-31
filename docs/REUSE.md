# Reuse

Use this map when adding a feature that needs an existing shared capability.
List an entry only when it has a plausible consumer beyond its original feature
and a stable owner. Keep feature-specific code and test helpers near their feature.

## Contracts and localization

- `packages/contracts/src/auth.constraints.ts` owns password limits and token
  lifetimes used by validation, auth configuration and email rendering.
- `packages/contracts/src/pagination.ts` and `pagination.constraints.ts` define
  bounded cursor queries and the `{ items, nextCursor }` response shape.
- `packages/contracts/src/pagination.types.ts` owns the framework-independent
  `CursorPage` type shared with frontend pagination.
- `packages/i18n/messages/<locale>.json` holds UI and email copy. The generated
  runtime supplies supported locales; `routing.json` maps stable internal paths
  to public paths. Use `packages/i18n/src/routing.ts` for localized links and
  external callback URLs.

## Web hooks and UX

- `packages/ui/src/components` and `src/styles/globals.css` provide reusable
  primitives and tokens. Put feature-specific composites in their feature.
- `apps/web/src/hooks/use-cursor-infinite-query.ts` handles cursor parameters
  while retaining native TanStack Query options. Include filters and page size
  in the caller's query key and forward abort signals.
- `apps/web/src/features/auth/session/queries/current-user.queries.ts` provides the
  identity query and fresh verification before entering protected routes.
- `apps/web/src/lib/query/private-cache.ts` cancels and removes private queries
  on identity transitions while preserving public queries. Build private query
  keys with `lib/query/query-keys.ts` so new features participate automatically.
- `apps/web/src/features/auth/shared/form-context.ts` and `features/auth/shared/hooks/use-auth-form.ts`
  compose shared TanStack Form contexts. Reuse `AuthInput` and
  `AuthSubmitButton` for matching auth forms; keep navigation and form
  feedback in feature hooks. Auth write options in
  `features/auth/shared/mutations/identity-mutation.ts` preserve provider results and clear
  private cache after successful identity writes.
- `apps/web/src/lib/api/client.ts` is the typed cookie-based HTTP client.
  Use `lib/auth/redirect.ts` for internal redirect validation.
- `apps/web/src/lib/api/contracts.ts` exposes response validators and identity
  types for feature queries; it selects the contract source for each backend.

## Server functions

- `apps/api-nestjs/src/shared/application/pagination/cursor-page.ts` builds a cursor page
  from `limit + 1` rows. The query must use a matching unique order and cursor.
- `apps/api-nestjs/src/modules/identity/presentation/guards/auth.guard.ts` reads the
  session through `ResolveSessionUseCase`. Nest controllers use `Public` and
  `CurrentUser` from `shared/presentation/auth/session.decorators.ts`.
- `apps/api-nestjs/src/shared/domain/verified-user.ts` enforces verified access
  for protected use cases. Map expected errors in `shared/presentation/filters/`.
- `apps/api-nestjs/src/shared/presentation/decorators/` owns HTTP quota configuration,
  overrides and exemptions. The optional Valkey store lives in `shared/infrastructure/rate-limit/`.
- `packages/core/src/email.ts` defines the framework-independent `EmailSender`
  port; `packages/email` renders localized HTML/text and provides transports.

Infrastructure setup, verification helpers and commands belong in
[DEVELOPMENT.md](DEVELOPMENT.md); boundaries and flows belong in
[ARCHITECTURE.md](ARCHITECTURE.md).
