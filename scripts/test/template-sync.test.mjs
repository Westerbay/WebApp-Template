import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { zipSync } from "fflate"
import { templateVariants } from "../template-profiles.mjs"
import { syncTemplates } from "../template-sync.mjs"

const files = {
  "README.md": Buffer.from("Start here"),
  ".env.example": Buffer.from("EXAMPLE="),
  "apps/api/package.json": Buffer.from('{"name":"@workspace/api"}'),
  ".github/workflows/ci.yml": Buffer.from("name: CI"),
  ".gitignore": Buffer.from("build"),
  "build/example": Buffer.from("tracked"),
}

function project(variant, extras) {
  const api = variant.backend === "rust" ? "Cargo.toml" : "src/index.ts"
  return zipSync({
    ...files,
    [`apps/api/${api}`]: Buffer.from(variant.repository),
    "packages/i18n/project.inlang/settings.json": Buffer.from(
      JSON.stringify({ locales: variant.locales.split(",") })
    ),
    ...extras,
  })
}

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "template-sync-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const remote = (name) => join(dir, name)
  const git = (name, ...args) =>
    execFileSync("git", ["-C", remote(name), ...args], {
      encoding: "utf8",
    }).trim()
  function pack(variant, extras = {}) {
    writeFileSync(
      join(dir, `webapp-template-${variant.artifact}.zip`),
      project(variant, extras)
    )
  }
  for (const variant of templateVariants) {
    execFileSync("git", [
      "init",
      "-q",
      "--bare",
      "-b",
      "main",
      remote(variant.repository),
    ])
    pack(variant)
  }
  return { git, pack, sync: (tag) => syncTemplates(dir, tag, remote) }
}

test("all README buttons create the matching generated project", () => {
  const readme = readFileSync(
    new URL("../../README.md", import.meta.url),
    "utf8"
  )
  const links = [
    ...readme.matchAll(
      /https:\/\/github\.com\/Westerbay\/(template-[\w-]+)\/generate/g
    ),
  ]
  assert.equal(links.length, 6)
  assert.deepEqual(
    links.map(([, name]) => name).sort(),
    templateVariants.map((v) => v.repository).sort()
  )
})

test("publishes each ZIP verbatim, skips retries and fast-forwards on upgrade", (t) => {
  const { git, pack, sync } = fixture(t)
  sync("v0.1.9")
  const heads = templateVariants.map(({ repository }) =>
    git(repository, "rev-parse", "main")
  )
  for (const { repository, backend } of templateVariants) {
    const api = backend === "rust" ? "Cargo.toml" : "src/index.ts"
    assert.equal(git(repository, "show", `main:apps/api/${api}`), repository)
    for (const [file, value] of Object.entries(files))
      assert.equal(git(repository, "show", `main:${file}`), value.toString())
  }
  sync("v0.1.9")
  assert.deepEqual(
    templateVariants.map(({ repository }) =>
      git(repository, "rev-parse", "main")
    ),
    heads
  )
  pack(templateVariants[0], { "README.md": Buffer.from("New version") })
  assert.throws(() => sync("v0.1.9"), /different content/)
  sync("v0.1.10")
  const first = templateVariants[0].repository
  assert.equal(git(first, "rev-parse", "main^"), heads[0])
  assert.equal(git(first, "show", "main:README.md"), "New version")
  assert.throws(() => sync("v0.1.9"), /older/)
})

test("a bad last ZIP prevents every push, including the first one", (t) => {
  const { git, pack, sync } = fixture(t)
  const last = templateVariants.at(-1)
  for (const path of [
    ".git/config",
    "../escape",
    ".env",
    "template/README.md",
  ]) {
    pack(last, { [path]: Buffer.from("invalid") })
    assert.throws(() => sync("v1.0.0"), /Unsafe/)
  }
  pack(last, {
    "packages/i18n/project.inlang/settings.json":
      Buffer.from('{"locales":["xx"]}'),
  })
  assert.throws(() => sync("v1.0.0"), /locales/)
  pack(last, { "apps/api/src/index.ts": Buffer.from("mixed") })
  assert.throws(() => sync("v1.0.0"), /backend/)
  assert.equal(git(templateVariants[0].repository, "branch"), "")
})

test("resumes a partial publication and stops on a manual edit", (t) => {
  const { git, pack, sync } = fixture(t)
  const { repository: first } = templateVariants[0]
  const { repository: last } = templateVariants.at(-1)
  assert.throws(() => sync("v1.0.0-rc.1"), /Expected vX.Y.Z/)
  pack(templateVariants[0], { "obsolete.txt": Buffer.from("removed later") })
  git(last, "config", "receive.denyCurrentBranch", "refuse")
  git(last, "config", "core.bare", "false")
  assert.throws(() => sync("v1.0.0"), /git .*push/)
  git(last, "config", "core.bare", "true")
  const published = git(first, "rev-parse", "main")
  sync("v1.0.0")
  assert.equal(git(first, "rev-parse", "main"), published)
  pack(templateVariants[0])
  sync("v1.0.1")
  assert.equal(git(first, "ls-tree", "main", "obsolete.txt"), "")
  const manual = git(
    last,
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.com",
    "commit-tree",
    "main^{tree}",
    "-p",
    "main",
    "-m",
    "Unrelated change"
  )
  git(last, "update-ref", "refs/heads/main", manual)
  assert.throws(() => sync("v1.0.2"), /Unexpected commit/)
  assert.equal(git(last, "rev-parse", "main"), manual)
  assert.equal(git(first, "rev-parse", "main^"), published)
})
