import { usersTableConfig } from "../users.config"
import { usersQueryOptions } from "../queries/users.queries"
import { getUsersPagination } from "../lib/users-pagination"
import { useCursorInfiniteQuery } from "@/hooks/use-cursor-infinite-query"
import { useUsersSearch } from "./use-users-search"

export function useUsersPagination() {
  const { search, appliedSearch, requestedIndex, goToPage } = useUsersSearch()
  const { pageSize } = usersTableConfig
  const query = useCursorInfiniteQuery(
    usersQueryOptions(pageSize, appliedSearch)
  )
  const pageCount = query.data?.pages.length ?? 0
  const pending = query.isFetching || search.pending
  const { pageIndex, hasCachedNextPage, canGoPrevious, canGoNext } =
    getUsersPagination({
      requestedIndex,
      pageCount,
      hasNextPage: query.hasNextPage,
      pending,
    })

  function onPreviousPage() {
    if (canGoPrevious) goToPage(pageIndex - 1)
  }

  async function loadNextPage() {
    const result = await query.fetchNextPage()
    if (!result.isError && (result.data?.pages.length ?? 0) > pageCount) {
      goToPage(pageCount)
    }
  }

  async function onNextPage() {
    if (!canGoNext) return
    if (hasCachedNextPage) return goToPage(pageIndex + 1)
    await loadNextPage()
  }

  async function onRetry() {
    if (pending) return
    // Retry the failed cursor even after navigating to an earlier cached page.
    if (query.isFetchNextPageError) return loadNextPage()
    await query.refetch()
  }

  return {
    search,
    error: query.isError ? { pending, onRetry } : null,
    query,
    tableState: { pageIndex, pageSize },
    knownPageCount: query.hasNextPage ? undefined : pageCount,
    pagination: {
      pageNumber: pageIndex + 1,
      canGoPrevious,
      canGoNext,
      onPreviousPage,
      onNextPage,
      loadingNextPage: query.isFetchingNextPage,
    },
  }
}
