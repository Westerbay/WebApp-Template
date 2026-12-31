import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import config from "../../packages/config/dependency-cruiser.mjs"
import tsConfig from "../tsconfig.boundaries.json" with { type: "json" }

const cli = fileURLToPath(
  new URL(
    "../../node_modules/dependency-cruiser/bin/dependency-cruiser.mjs",
    import.meta.url
  )
)

export async function checkBoundaries(t, files) {
  const directory = await mkdtemp(join(tmpdir(), "template-boundaries-"))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const sources = {
    "package.json": JSON.stringify({ type: "module" }),
    "apps/web/tsconfig.json": JSON.stringify({
      include: ["../../**/*.ts"],
      compilerOptions: {
        paths: {
          "@/*": ["./src/*"],
          "@server/*": ["../api/src/*"],
          "@workspace/database": ["../../packages/database/src/index.ts"],
        },
      },
    }),
    "scripts/tsconfig.boundaries.json": JSON.stringify(tsConfig),
    "boundaries.json": JSON.stringify({
      ...config,
      options: {
        ...config.options,
        tsConfig: {
          fileName: join(directory, "scripts/tsconfig.boundaries.json"),
        },
      },
    }),
    "packages/database/src/index.ts": "export interface User { id: string }\n",
    "packages/contracts/src/identity.ts":
      "export interface Identity { id: string }\n",
    ...files,
  }
  for (const [path, content] of Object.entries(sources)) {
    const target = join(directory, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, content)
  }
  const result = spawnSync(
    process.execPath,
    [
      cli,
      "--config",
      "boundaries.json",
      "--output-type",
      "json",
      "apps",
      "packages",
    ],
    {
      cwd: directory,
      encoding: "utf8",
    }
  )
  if (result.error) throw result.error
  assert.ok(result.stdout, result.stderr)
  const report = JSON.parse(result.stdout)
  assert.ok(report.summary, result.stderr)
  assert.equal(result.status, 0, result.stderr)
  // JSON reports are informational; the CI command uses the error reporter.
  const validation = spawnSync(
    process.execPath,
    [
      cli,
      "--config",
      "boundaries.json",
      "--output-type",
      "err",
      "apps",
      "packages",
    ],
    { cwd: directory, encoding: "utf8" }
  )
  if (validation.error) throw validation.error
  assert.equal(validation.signal, null, validation.stderr)
  assert.equal(
    validation.status === 0,
    report.summary.error === 0,
    validation.stderr
  )
  return report.summary.violations
}
