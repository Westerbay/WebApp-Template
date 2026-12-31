import type { ReactNode } from "react"

export function AuthNavigation({ children }: { children: ReactNode }) {
  return (
    <nav className="flex flex-col gap-3 text-sm underline underline-offset-4 max-sm:gap-0 max-sm:*:flex max-sm:*:min-h-11 max-sm:*:items-center">
      {children}
    </nav>
  )
}
