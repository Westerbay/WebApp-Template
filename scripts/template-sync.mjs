import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { isStableTag, templateVariants } from "./template-profiles.mjs"

const extractor = fileURLToPath(
  new URL("./template-extract.py", import.meta.url)
)
const branch = "refs/heads/main"

export function unpackTemplate(
  directory,
  project,
  { artifact, backend, locales }
) {
  const zip = join(directory, `webapp-template-${artifact}.zip`)
  execFileSync("python3", [extractor, zip, project], { stdio: "pipe" })
  const settings = join(project, "packages/i18n/project.inlang/settings.json")
  const languages = JSON.parse(readFileSync(settings, "utf8")).locales
  if (languages.join(",") !== locales)
    throw new Error(`Unexpected locales in ${zip}`)
  // Both APIs have a package.json so pnpm can launch the selected backend.
  const nest = existsSync(join(project, "apps/api/src/index.ts"))
  const rust = existsSync(join(project, "apps/api/Cargo.toml"))
  if (nest !== (backend === "nestjs") || rust !== (backend === "rust"))
    throw new Error(`Unexpected backend in ${zip}`)
}

function projectGit(project) {
  return (...args) =>
    execFileSync(
      "git",
      [
        "-c",
        "credential.helper=",
        "-c",
        "credential.helper=!gh auth git-credential",
        "-c",
        "core.autocrlf=false",
        "-c",
        "user.name=github-actions[bot]",
        "-c",
        "user.email=41898282+github-actions[bot]@users.noreply.github.com",
        ...args,
      ],
      {
        cwd: project,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "inherit"],
      }
    ).trim()
}

function currentVersion(git, repository, prefix) {
  const heads = git("ls-remote", "--heads", "origin")
  if (!heads) return
  if (!heads.split("\n").some((line) => line.endsWith(`\t${branch}`)))
    throw new Error(`Missing main branch in ${repository}`)
  git("fetch", "--quiet", "--depth=1", "origin", branch)
  const subject = git("log", "-1", "--format=%s", "FETCH_HEAD")
  const version = subject.slice(prefix.length)
  if (!subject.startsWith(prefix) || !isStableTag(version))
    throw new Error(`Unexpected commit on ${repository}/main: ${subject}`)
  return version
}

function prepareUpdate(project, repository, tag, remote) {
  const git = projectGit(project)
  git("init", "--quiet", "-b", "main")
  git("remote", "add", "origin", remote)
  const prefix = `chore(template): publish ${repository} `
  const current = currentVersion(git, repository, prefix)
  if (current && current.localeCompare(tag, "en", { numeric: true }) > 0)
    throw new Error(
      `Refusing older release ${tag} for ${repository} (${current})`
    )

  // A fresh index mirrors the ZIP, including ignored files and upstream removals.
  git("add", "--force", "--all", "--", ".")
  const tree = git("write-tree")
  if (current === tag) {
    if (tree !== git("rev-parse", "FETCH_HEAD^{tree}"))
      throw new Error(`${repository} already has different content for ${tag}`)
    console.log(`${repository} is already at ${tag}`)
    return
  }
  const parents = current ? ["-p", "FETCH_HEAD"] : []
  const commit = git("commit-tree", tree, ...parents, "-m", prefix + tag)
  return () => {
    git("push", "origin", `${commit}:${branch}`)
    if (git("ls-remote", "origin", branch) !== `${commit}\t${branch}`)
      throw new Error(`Could not verify ${repository}/main after push`)
    console.log(`Published ${repository} at ${tag} (${commit})`)
  }
}

export function syncTemplates(directory, tag, remote) {
  if (!isStableTag(tag)) throw new Error(`Expected vX.Y.Z, got ${tag}`)
  const root = mkdtempSync(join(tmpdir(), "template-publish-"))
  try {
    const updates = templateVariants.map((variant) => {
      const project = join(root, variant.repository)
      unpackTemplate(directory, project, variant)
      return prepareUpdate(
        project,
        variant.repository,
        tag,
        remote(variant.repository)
      )
    })
    // Check every archive and remote before the first fast-forward push.
    for (const update of updates) update?.()
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  if (
    process.env.GITHUB_REPOSITORY !== "Westerbay/WebApp-Template" ||
    !process.env.GH_TOKEN
  )
    throw new Error("Publishing requires the source workflow and an App token")
  syncTemplates(
    "release",
    process.env.GITHUB_REF_NAME,
    (name) => `https://github.com/Westerbay/${name}.git`
  )
}
