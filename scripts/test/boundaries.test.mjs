import assert from "node:assert/strict"
import { test } from "node:test"
import { checkBoundaries } from "./check-boundaries.mjs"

test("rejects server dependencies through relative, dynamic, aliased and type imports", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/api/src/internal.ts": "export const internal = 1\n",
    "apps/web/src/relative.ts":
      'export { internal } from "../../api/src/internal.js"\n',
    "apps/web/src/dynamic.ts": 'void import("@workspace/database")\n',
    "apps/web/src/type.ts":
      'import type { User } from "@workspace/database"\nexport type Result = User\n',
    "apps/web/src/alias.ts": 'export { internal } from "@server/internal"\n',
  })
  const rejected = violations
    .filter(({ rule }) => rule.name === "web-no-server")
    .map(({ from }) => from)
    .sort()
  assert.deepEqual(rejected, [
    "apps/web/src/alias.ts",
    "apps/web/src/dynamic.ts",
    "apps/web/src/relative.ts",
    "apps/web/src/type.ts",
  ])
})

test("protects the named NestJS source backend", async (t) => {
  const backend = "api-nestjs"
  const source = `apps/${backend}/src`
  const violations = await checkBoundaries(t, {
    [`${source}/modules/users/model.ts`]: "export const user = 1\n",
    [`${source}/shared/infrastructure/coupled.ts`]:
      'export { user } from "../../modules/users/model.js"\n',
    "apps/web/src/coupled.ts": `export { user } from "../../${backend}/src/modules/users/model.js"\n`,
  })
  assert.deepEqual(violations.map(({ rule }) => rule.name).sort(), [
    "api-support-no-modules",
    "web-no-server",
  ])
})

test("rejects application dependencies in packages and UI business contracts", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/api/src/internal.ts": "export const internal = 1\n",
    "packages/email/src/index.ts":
      'export { internal } from "../../../apps/api/src/internal.js"\n',
    "packages/ui/src/widget.ts":
      'import type { Identity } from "../../contracts/src/identity.js"\nexport type Widget = Identity\n',
    "apps/web/src/widget.ts": "export const widget = 1\n",
    "apps/api/src/ui.ts": 'export { widget } from "../../web/src/widget.js"\n',
  })
  const names = violations.map(({ rule }) => rule.name)
  assert.ok(names.includes("packages-no-apps"))
  assert.ok(names.includes("ui-no-business-dependencies"))
  assert.ok(names.includes("api-no-web"))
})

test("keeps core and contracts independent of server and framework types", async (t) => {
  const violations = await checkBoundaries(t, {
    "packages/core/src/port.ts":
      'import type { User } from "../../database/src/index.js"\nexport type Port = User\n',
    "packages/contracts/src/runtime.ts":
      'import type { IncomingMessage } from "node:http"\nexport type Request = IncomingMessage\n',
    "node_modules/@nestjs/common/package.json": JSON.stringify({
      name: "@nestjs/common",
      types: "index.d.ts",
    }),
    "node_modules/@nestjs/common/index.d.ts":
      "export interface NestApplication { close(): Promise<void> }\n",
    "packages/core/src/framework.ts":
      'import type { NestApplication } from "@nestjs/common"\nexport type FrameworkPort = NestApplication\n',
  })
  const names = violations.map(({ rule }) => rule.name)
  assert.ok(names.includes("core-independent"))
  assert.ok(names.includes("contracts-independent"))
  assert.ok(
    violations.some(
      ({ from, rule }) =>
        from === "packages/core/src/framework.ts" &&
        rule.name === "core-independent"
    )
  )
})

test("allows web contracts and API persistence adapters", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/identity.ts":
      'import type { Identity } from "../../../packages/contracts/src/identity.js"\nexport type CurrentUser = Identity\n',
    "apps/api/src/users.ts":
      'import type { User } from "../../../packages/database/src/index.js"\nexport type Result = User\n',
  })
  assert.deepEqual(violations, [])
})

test("fails when an unresolved alias would hide a dependency from the graph", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/missing.ts": 'void import("@/missing-adapter")\n',
  })
  assert.ok(
    violations.some(({ rule }) => rule.name === "unresolved-source-import")
  )
})

test("rejects cross-feature dependencies without listing feature names", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/features/catalog/model.ts":
      "export interface Product { id: string }\n",
    "apps/web/src/features/checkout/relative.ts":
      'import type { Product } from "../catalog/model.js"\nexport type Item = Product\n',
    "apps/web/src/features/catalog/dynamic.ts":
      'void import("@/features/checkout/relative")\n',
    "apps/web/src/features/checkout/alias.ts":
      'export type { Product } from "@/features/catalog/model"\n',
  })
  assert.deepEqual(
    violations
      .filter(({ rule }) => rule.name === "web-features-independent")
      .map(({ from }) => from)
      .sort(),
    [
      "apps/web/src/features/catalog/dynamic.ts",
      "apps/web/src/features/checkout/alias.ts",
      "apps/web/src/features/checkout/relative.ts",
    ]
  )
})

test("rejects composition dependencies from shared libraries and features", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/routes/page.ts": "export const page = 1\n",
    "apps/web/src/app/components/shell.ts": "export const shell = 1\n",
    "apps/web/src/features/catalog/model.ts": "export const product = 1\n",
    "apps/web/src/lib/coupled.ts":
      'export { product } from "@/features/catalog/model"\nexport { shell } from "@/app/components/shell"\n',
    "apps/web/src/features/catalog/coupled.ts":
      'export { page } from "@/routes/page"\nexport { shell } from "@/app/components/shell"\n',
  })
  assert.equal(
    violations.filter(({ rule }) => rule.name === "web-lib-no-composition")
      .length,
    2
  )
  assert.equal(
    violations.filter(({ rule }) => rule.name === "web-features-no-composition")
      .length,
    2
  )
})

test("allows page composition, feature-local imports and shared mechanisms", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/lib/query.ts": "export const query = 1\n",
    "apps/web/src/features/catalog/model.ts":
      "export interface Product { id: string }\n",
    "apps/web/src/features/catalog/view.ts":
      'export type { Product } from "./model.js"\nexport { query } from "@/lib/query"\n',
    "apps/web/src/features/checkout/view.ts": "export const checkout = 1\n",
    "apps/web/src/routes/home.ts":
      'export * from "@/features/catalog/view"\nexport * from "@/features/checkout/view"\n',
    "apps/web/src/app/components/header.ts":
      'export * from "@/features/catalog/view"\n',
  })
  assert.deepEqual(violations, [])
})

test("rejects API cross-module dependencies for newly introduced modules", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/api/src/modules/catalog/model.ts":
      "export interface Product { id: string }\n",
    "apps/api/src/modules/orders/types.ts":
      'import type { Product } from "../catalog/model.js"\nexport type Item = Product\n',
    "apps/api/src/modules/catalog/loader.ts":
      'void import("../orders/types.js")\n',
  })
  assert.deepEqual(
    violations
      .filter(({ rule }) => rule.name === "api-modules-independent")
      .map(({ from }) => from)
      .sort(),
    [
      "apps/api/src/modules/catalog/loader.ts",
      "apps/api/src/modules/orders/types.ts",
    ]
  )
})

test("rejects API support imports of modules and upward imports of composition", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/api/src/modules/catalog/model.ts": "export const product = 1\n",
    "apps/api/src/bootstrap/create-app.ts": "export const app = 1\n",
    "apps/api/src/bootstrap/server.ts": "export const start = 1\n",
    "apps/api/src/index.ts": "export const main = 1\n",
    "apps/api/src/openapi/document.ts": "export const document = 1\n",
    "apps/api/src/shared/infrastructure/coupled.ts":
      'export { product } from "../../modules/catalog/model.js"\nexport { start } from "../../bootstrap/server.js"\n',
    "apps/api/src/config/coupled.ts":
      'export { product } from "../modules/catalog/model.js"\nexport { main } from "../index.js"\n',
    "apps/api/src/modules/catalog/coupled.ts":
      'export { app } from "../../bootstrap/create-app.js"\nexport { document } from "../../openapi/document.js"\n',
  })
  assert.equal(
    violations.filter(({ rule }) => rule.name === "api-support-no-modules")
      .length,
    2
  )
  assert.equal(
    violations.filter(
      ({ rule }) => rule.name === "api-no-composition-dependencies"
    ).length,
    4
  )
})

test("allows API composition, local module code and persistence adapters", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/api/src/config/options.ts": "export const options = 1\n",
    "apps/api/src/shared/infrastructure/helper.ts":
      'export { options } from "../../config/options.js"\n',
    "apps/api/src/modules/catalog/model.ts":
      'export type { User } from "../../../../../packages/database/src/index.js"\n',
    "apps/api/src/modules/catalog/controller.ts":
      'export type { User } from "./model.js"\nexport { options } from "../../shared/infrastructure/helper.js"\n',
    "apps/api/src/modules/orders/controller.ts": "export const orders = 1\n",
    "apps/api/src/bootstrap/create-app.ts":
      'export * from "../modules/catalog/controller.js"\nexport * from "../modules/orders/controller.js"\n',
    "apps/api/src/openapi/generate.ts":
      'export * from "../bootstrap/create-app.js"\n',
    "apps/api/src/bootstrap/server.ts": 'export * from "./create-app.js"\n',
    "apps/api/src/index.ts": 'export * from "./bootstrap/server.js"\n',
  })
  assert.deepEqual(violations, [])
})

test("keeps the domain and application independent of HTTP, SQL and composition", async (t) => {
  const source = "apps/api/src"
  const users = `${source}/modules/users`
  const violations = await checkBoundaries(t, {
    [`${source}/shared/domain/session.ts`]: "export type Session = string",
    [`${source}/shared/application/page.ts`]: "export type Page = number",
    [`${users}/domain/access.ts`]:
      'export type { Session } from "../../../shared/domain/session.js"\nexport type { Page } from "../../../shared/application/page.js"',
    [`${users}/application/reader.ts`]:
      'export type { Session } from "../domain/access.js"\nexport type { Page } from "../../../shared/application/page.js"',
    [`${users}/infrastructure/sql.ts`]:
      'export type { Session } from "../application/reader.js"',
    [`${users}/infrastructure/leak.ts`]:
      'export * from "../presentation/controller.js"',
    [`${source}/shared/infrastructure/storage.ts`]: "export const storage = 1",
    [`${users}/presentation/leak.ts`]:
      'export * from "../../../shared/infrastructure/storage.js"',
    [`${users}/application/leak.ts`]:
      'import type { User } from "@workspace/database"\nexport type Row = User\nvoid import("../infrastructure/sql.js")\nvoid import("node:http")',
    [`${users}/presentation/controller.ts`]:
      'export type { Session } from "../infrastructure/sql.js"',
    [`${source}/bootstrap/server.ts`]: "export const app = 1",
    [`${source}/shared/infrastructure/leak.ts`]:
      'export * from "../../bootstrap/server.js"\nexport * from "../../modules/users/domain/access.js"',
  })
  assert.deepEqual(violations.map(({ rule }) => rule.name).sort(), [
    "api-application-inward",
    "api-application-inward",
    "api-application-inward",
    "api-domain-inward",
    "api-infrastructure-no-presentation",
    "api-no-composition-dependencies",
    "api-presentation-no-adapters",
    "api-presentation-no-adapters",
    "api-support-no-modules",
  ])
})

test("keeps views away from data fetching and shared hooks away from app state", async (t) => {
  const violations = await checkBoundaries(t, {
    "apps/web/src/app/layouts/shell.ts": "export const shell = 1",
    "apps/web/src/lib/api/client.ts": "export const apiClient = 1",
    "apps/web/src/hooks/use-request.ts": 'export * from "@/app/layouts/shell"',
    "apps/web/src/features/users/queries/users.ts":
      'export * from "@/lib/api/client"',
    "apps/web/src/features/users/users.view.tsx":
      'export * from "@/lib/api/client"\nvoid import("./queries/users")',
    "apps/web/src/features/users/components/row.tsx":
      'export * from "@/app/layouts/shell"',
    "apps/web/src/features/users/users.container.tsx":
      'export * from "./queries/users"',
  })
  assert.deepEqual(violations.map(({ rule }) => rule.name).sort(), [
    "web-features-no-composition",
    "web-lib-no-composition",
    "web-view-no-data-access",
    "web-view-no-data-access",
  ])
})
