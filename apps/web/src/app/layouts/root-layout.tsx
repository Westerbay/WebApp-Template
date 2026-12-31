import { Outlet } from "@tanstack/react-router"
import { skip_content } from "@workspace/i18n/messages"
import { AppHeader } from "../components/app-header"

export function RootLayout() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {skip_content()}
      </a>
      <AppHeader />
      <main id="main-content">
        <Outlet />
      </main>
    </>
  )
}
