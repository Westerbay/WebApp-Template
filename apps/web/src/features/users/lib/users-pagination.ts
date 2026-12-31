interface UsersPageState {
  requestedIndex: number
  pageCount: number
  hasNextPage: boolean
  pending: boolean
}

export function getUsersPagination({
  requestedIndex,
  pageCount,
  hasNextPage,
  pending,
}: UsersPageState) {
  const pageIndex = Math.min(requestedIndex, Math.max(0, pageCount - 1))
  const hasCachedNextPage = pageIndex + 1 < pageCount
  return {
    pageIndex,
    hasCachedNextPage,
    canGoPrevious: pageIndex > 0 && !pending,
    canGoNext: (hasCachedNextPage || hasNextPage) && !pending,
  }
}
