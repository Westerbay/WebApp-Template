import { useState } from "react"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usersTableConfig } from "../users.config"
import type { ChangeEvent } from "react"

export function useUsersSearch() {
  const [navigation, setNavigation] = useState({ search: "", pageIndex: 0 })
  const filter = navigation.search.trim()
  const appliedSearch = useDebouncedValue(
    filter,
    usersTableConfig.searchDebounceMs
  )

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    setNavigation({ search: event.target.value, pageIndex: 0 })
  }

  function goToPage(pageIndex: number) {
    // A previous filter's pending request can resolve after typing starts.
    setNavigation((current) =>
      current.search.trim() === appliedSearch
        ? { ...current, pageIndex }
        : current
    )
  }

  return {
    search: {
      value: navigation.search,
      pending: filter !== appliedSearch,
      onChange,
    },
    appliedSearch,
    requestedIndex: navigation.pageIndex,
    goToPage,
  }
}
