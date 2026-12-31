export const templateProfiles = [
  { id: "en", locales: ["en"], docsLocale: "en" },
  { id: "fr", locales: ["fr"], docsLocale: "fr" },
  { id: "multilingual", locales: ["en", "fr"], docsLocale: "en" },
]

export function artifactId(id, backend) {
  return backend === "nestjs" ? id : `${id}-${backend}`
}

export const templateVariants = templateProfiles.flatMap(({ id, locales }) =>
  ["nestjs", "rust"].map((backend) => ({
    id,
    backend,
    artifact: artifactId(id, backend),
    locales: locales.join(","),
    repository: `template-${backend}-${id}`,
  }))
)

export function isStableTag(tag) {
  return /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(tag)
}

if (import.meta.main) {
  if (process.argv[2] === "--repositories") {
    if (isStableTag(process.argv[3]))
      console.log(
        templateVariants.map(({ repository }) => repository).join(",")
      )
  } else console.log(JSON.stringify({ include: templateVariants }))
}
