import { resolve } from "node:path"

const apiSource = "^apps/api(?:-nestjs|-rust)?/src/"
const apiLayer = apiSource + "(?:shared|modules/[^/]+)/"
const webSource = "^apps/web/src/"
const webComposition = "(?:app/|routes/|router\\.tsx?$|server\\.ts$)"

export default {
  forbidden: [
    {
      name: "unresolved-source-import",
      severity: "error",
      comment:
        "Unresolved imports must not silently bypass boundaries. Vite resolves CSS URL assets.",
      from: { path: "^(apps/[^/]+|packages/[^/]+)/src/" },
      to: { couldNotResolve: true, pathNot: "\\.css\\?url$" },
    },
    {
      name: "web-no-server",
      severity: "error",
      comment:
        "The web consumes public contracts, never server implementations.",
      from: { path: "^apps/web/src/" },
      to: {
        path: "^(apps/api(?:-nestjs|-rust)?/|packages/(?:database|email|core)/|@workspace/(?:database|email|core)(?:/|$))",
      },
    },
    {
      name: "web-lib-no-composition",
      severity: "error",
      comment:
        "Shared web mechanisms cannot depend on features or page composition.",
      from: { path: webSource + "(?:lib|hooks)/" },
      to: {
        path: webSource + "(?:features/|" + webComposition + ")",
      },
    },
    {
      name: "web-features-no-composition",
      severity: "error",
      comment:
        "Features are composed by routes and the application shell, never the reverse.",
      from: { path: "^apps/web/src/features/" },
      to: {
        path: webSource + webComposition,
      },
    },
    {
      name: "web-features-independent",
      severity: "error",
      comment:
        "Compose different features in routes or the application shell; share generic mechanisms through lib.",
      from: { path: "^apps/web/src/features/([^/]+)/" },
      to: {
        path: "^apps/web/src/features/",
        pathNot: "^apps/web/src/features/$1/",
      },
    },
    {
      name: "web-view-no-data-access",
      severity: "error",
      comment: "Pass data and actions to views through props.",
      from: { path: webSource + "(?:.*\\.view|.*/components/.*)\\.tsx$" },
      to: {
        path: "^apps/web/src/(?:lib/(?:api/client|auth/auth-client|query/)|features/.*/(?:queries|mutations)/)|(?:^|/node_modules/)(?:@tanstack/react-query|better-auth|openapi-fetch)(?:/|$)",
      },
    },
    {
      name: "api-domain-inward",
      severity: "error",
      comment:
        "Keep domain rules independent of frameworks, transport and application code.",
      from: { path: apiLayer + "domain/" },
      to: { pathNot: apiLayer + "domain/" },
    },
    {
      name: "api-application-inward",
      severity: "error",
      comment: "Use cases depend on domain rules, ports and standalone types.",
      from: { path: apiLayer + "application/" },
      to: {
        pathNot:
          apiLayer +
          "(?:application|domain)/|^packages/(?:core/src/|contracts/src/pagination\\.types\\.ts$)",
      },
    },
    {
      name: "api-presentation-no-adapters",
      severity: "error",
      comment:
        "Inject application operations into controllers instead of querying storage.",
      from: { path: apiLayer + "presentation/" },
      to: {
        path:
          apiLayer +
          "infrastructure/|^packages/database/|(?:^|/node_modules/)drizzle-orm(?:/|$)",
      },
    },
    {
      name: "api-infrastructure-no-presentation",
      severity: "error",
      comment:
        "Adapters implement application ports without depending on HTTP handlers.",
      from: { path: apiLayer + "infrastructure/" },
      to: { path: apiLayer + "presentation/" },
    },
    {
      name: "api-no-web",
      severity: "error",
      from: { path: "^apps/api(?:-nestjs|-rust)?/src/" },
      to: { path: "^(apps/web/|packages/ui/|@workspace/ui(?:/|$))" },
    },
    {
      name: "api-modules-independent",
      severity: "error",
      comment:
        "Compose API modules in the application; share generic mechanisms through shared or packages.",
      from: { path: "^apps/api(?:-nestjs|-rust)?/src/modules/([^/]+)/" },
      to: {
        path: "^apps/api(?:-nestjs|-rust)?/src/modules/",
        pathNot: "^apps/api(?:-nestjs|-rust)?/src/modules/$1/",
      },
    },
    {
      name: "api-support-no-modules",
      severity: "error",
      comment:
        "Shared code and configuration cannot depend on application modules.",
      from: {
        path: apiSource + "(?:shared|config)/",
      },
      to: { path: "^apps/api(?:-nestjs|-rust)?/src/modules/" },
    },
    {
      name: "api-no-composition-dependencies",
      severity: "error",
      comment:
        "Modules, shared code and configuration cannot import runtime or OpenAPI composition.",
      from: {
        path: apiSource + "(?:modules|shared|config)/",
      },
      to: {
        path: apiSource + "(?:bootstrap/|index\\.ts$|openapi/)",
      },
    },
    {
      name: "packages-no-apps",
      severity: "error",
      comment: "Shared packages cannot depend on application composition.",
      from: { path: "^packages/[^/]+/src/" },
      to: { path: "^apps/" },
    },
    {
      name: "core-independent",
      severity: "error",
      comment: "Core ports have no runtime, framework or adapter dependencies.",
      from: { path: "^packages/core/src/" },
      to: { pathNot: "^packages/core/src/" },
    },
    {
      name: "contracts-independent",
      severity: "error",
      comment: "Public schemas depend only on other contracts and Zod.",
      from: { path: "^packages/contracts/src/" },
      to: { pathNot: "^packages/contracts/src/|(^|/)node_modules/zod/" },
    },
    {
      name: "ui-no-business-dependencies",
      severity: "error",
      comment:
        "UI primitives do not depend on application features or business packages.",
      from: { path: "^packages/ui/src/" },
      to: { path: "^(apps/|packages/(?!ui/)|@workspace/(?!ui(?:/|$)))" },
    },
  ],
  options: {
    exclude: { path: "^apps/api(?:-rust)?/target(?:/|$)" },
    doNotFollow: {
      path: "(^|/)(?:node_modules|dist|test|generated|\\.output|\\.tanstack)(?:/|$)",
    },
    tsPreCompilationDeps: true,
    // The resolver needs an explicit baseUrl for aliases in a nested tsconfig.
    tsConfig: { fileName: resolve("scripts/tsconfig.boundaries.json") },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["types", "import", "node", "default"],
    },
  },
}
