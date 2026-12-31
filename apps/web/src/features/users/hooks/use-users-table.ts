import { useId, useMemo } from "react"
import { getCoreRowModel, useReactTable } from "@tanstack/react-table"
import { getUsersColumns } from "../lib/users-columns"
import { useUsersPagination } from "./use-users-pagination"
import type { CurrentUser } from "@/lib/api/contracts"

const UNKNOWN_PAGE_COUNT = -1
const emptyUsers: Array<CurrentUser> = []

function getUserRowId(user: CurrentUser) {
  return user.id
}

export function useUsersTable() {
  const titleId = useId()
  const { query, search, error, pagination, tableState, knownPageCount } =
    useUsersPagination()
  const rows = query.data?.pages[tableState.pageIndex]?.items
  const columns = useMemo(getUsersColumns, [])
  const table = useReactTable({
    data: rows ?? emptyUsers,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: getUserRowId,
    manualPagination: true,
    pageCount: knownPageCount ?? UNKNOWN_PAGE_COUNT,
    state: { pagination: tableState },
  })
  return {
    titleId,
    search,
    error,
    isLoading: query.isPending,
    pagination: rows ? pagination : null,
    content: rows
      ? {
          headerGroups: table.getHeaderGroups(),
          rows: table.getRowModel().rows,
          columnCount: table.getVisibleLeafColumns().length,
          pending: query.isFetching,
        }
      : null,
  }
}
