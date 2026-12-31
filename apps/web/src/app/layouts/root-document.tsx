import { HeadContent, Scripts } from "@tanstack/react-router"
import { getLocale } from "@workspace/i18n/runtime"
import { AppProviders } from "../providers/app-providers"
import type { ReactNode } from "react"

export function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
        <Scripts />
      </body>
    </html>
  )
}
