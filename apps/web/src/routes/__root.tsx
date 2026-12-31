import { createRootRouteWithContext } from "@tanstack/react-router"
import projectConfig from "@workspace/config/project" with { type: "json" }
import { project_description } from "@workspace/i18n/messages"
import { RootDocument } from "@/app/layouts/root-document"
import { RootLayout } from "@/app/layouts/root-layout"
import { NotFoundPage } from "@/app/pages/not-found-page"
import { ErrorPage } from "@/app/pages/error-page"
import type { RouterContext } from "@/router"
import appCss from "@workspace/ui/globals.css?url"

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: projectConfig.name },
      { name: "description", content: project_description() },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
  component: RootLayout,
  shellComponent: RootDocument,
})
