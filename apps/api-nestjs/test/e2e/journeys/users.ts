import { expect as browserExpect } from "@playwright/test"
import * as messages from "@workspace/i18n/messages"
import { expect } from "vitest"
import { usersTableConfig } from "../../../../web/src/features/users/users.config.js"
import { AUTH_FIXTURES } from "../../../src/seeds/auth/scenario.js"

import { testLocale } from "../support/locale.js"
import type { Locator, Page, Request, Route } from "@playwright/test"

function usersTable(page: Page) {
  return page.getByRole("table", {
    name: messages.users_title({}, { locale: testLocale }),
  })
}

function previousButton(page: Page) {
  return page.getByRole("button", {
    name: messages.users_previous({}, { locale: testLocale }),
  })
}

function nextButton(page: Page) {
  return page.getByRole("button", {
    name: messages.users_next({}, { locale: testLocale }),
  })
}

async function expectPageNumber(page: Page, pageNumber: number) {
  await browserExpect(
    page.getByRole("status").filter({
      hasText: messages.users_page(
        { page: pageNumber },
        { locale: testLocale }
      ),
    })
  ).toBeVisible()
}

function trackCursorRequests() {
  let rejectNextPage = false
  let count = 0

  async function handleRequest(route: Route) {
    const url = new URL(route.request().url())
    if (url.searchParams.has("cursor")) {
      count += 1
      if (rejectNextPage) {
        rejectNextPage = false
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ code: "SERVICE_UNAVAILABLE" }),
        })
        return
      }
    }
    await route.continue()
  }

  return {
    handleRequest,
    count: () => count,
    rejectNext() {
      rejectNextPage = true
    },
  }
}

async function expectNextPageFailure(page: Page) {
  await nextButton(page).click()
  await browserExpect(page.getByRole("alert")).toContainText(
    messages.users_error({}, { locale: testLocale })
  )
}

async function retryFailedPage(page: Page, pageNumber: number) {
  await page
    .getByRole("button", { name: messages.retry({}, { locale: testLocale }) })
    .click()
  await expectPageNumber(page, pageNumber)
  await browserExpect(page.getByRole("alert")).toHaveCount(0)
}

async function checkCachedNavigation(
  page: Page,
  requests: ReturnType<typeof trackCursorRequests>
) {
  const rows = usersTable(page).locator("tbody")
  const firstPage = await rows.textContent()
  requests.rejectNext()
  await expectNextPageFailure(page)
  expect(await rows.textContent()).toBe(firstPage)
  await retryFailedPage(page, 2)
  expect(await rows.textContent()).not.toBe(firstPage)

  const requestsAfterSecondPage = requests.count()
  await previousButton(page).click()
  await expectPageNumber(page, 1)
  expect(await rows.textContent()).toBe(firstPage)
  expect(requests.count()).toBe(requestsAfterSecondPage)
  await nextButton(page).click()
  await expectPageNumber(page, 2)
  expect(requests.count()).toBe(requestsAfterSecondPage)
}

async function checkRetryAfterBacktracking(page: Page) {
  await expectNextPageFailure(page)
  await previousButton(page).click()
  await expectPageNumber(page, 1)
  await retryFailedPage(page, 3)
}

export async function checkUsersPagination(page: Page) {
  await browserExpect(
    page.getByRole("navigation", {
      name: messages.users_pagination_label({}, { locale: testLocale }),
    })
  ).toBeVisible()
  const pageSize = usersTableConfig.pageSize
  const totalUsers = AUTH_FIXTURES.length + 1
  const lastPage = Math.ceil(totalUsers / pageSize)
  const lastPageSize = totalUsers % pageSize || pageSize
  const table = usersTable(page)
  await browserExpect(table).toBeVisible()
  await browserExpect(table.locator("tbody tr")).toHaveCount(pageSize)
  await browserExpect(previousButton(page)).toBeDisabled()

  const requests = trackCursorRequests()
  await page.route("**/api/users?*", requests.handleRequest)
  try {
    await checkCachedNavigation(page, requests)
    if (lastPage >= 3) {
      requests.rejectNext()
      await checkRetryAfterBacktracking(page)
    }
    for (let pageNumber = 4; pageNumber <= lastPage; pageNumber += 1) {
      await nextButton(page).click()
      await expectPageNumber(page, pageNumber)
    }
    await browserExpect(table.locator("tbody tr")).toHaveCount(lastPageSize)
    await browserExpect(nextButton(page)).toBeDisabled()
  } finally {
    await page.unroute("**/api/users?*", requests.handleRequest)
  }
}

async function typeDebouncedSearch(
  page: Page,
  search: Locator,
  requests: Array<URL>
) {
  await search.fill("bro")
  await page.clock.runFor(200)
  await search.fill("browser@")
  await page.clock.runFor(200)
  await search.fill("browser@example.test")
  await page.clock.runFor(usersTableConfig.searchDebounceMs - 1)
  expect(requests).toHaveLength(0)
  const searchResponse = page.waitForResponse((response) => {
    const url = new URL(response.url())
    return (
      url.pathname === "/api/users" &&
      url.searchParams.get("search") === "browser@example.test"
    )
  })
  await page.clock.runFor(1)
  await searchResponse
  // Resume notification timers once the debounce boundary has been checked.
  await page.clock.resume()
}

export async function checkUsersSearch(page: Page) {
  const search = page
    .getByRole("search", {
      name: messages.users_title({}, { locale: testLocale }),
    })
    .getByRole("searchbox", {
      name: messages.users_search_label({}, { locale: testLocale }),
    })
  const table = usersTable(page)
  const requests: Array<URL> = []
  const recordRequest = (request: Request) => {
    const url = new URL(request.url())
    if (url.pathname === "/api/users") requests.push(url)
  }
  page.on("request", recordRequest)
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  try {
    await typeDebouncedSearch(page, search, requests)
    await browserExpect(table.locator("tbody tr")).toHaveCount(1)
    await browserExpect(table).toContainText("browser@example.test")
    expect(requests).toHaveLength(1)
    expect(requests[0]?.searchParams.has("cursor")).toBe(false)
    await browserExpect(previousButton(page)).toBeDisabled()
    await page.screenshot({
      path: `../../output/playwright/${testLocale}/users-search-mobile.png`,
      fullPage: true,
    })
    await search.fill("no-user-matches-this-search")
    await browserExpect(table).toContainText(
      messages.users_empty({}, { locale: testLocale })
    )
    await search.fill("")
    await browserExpect(table.locator("tbody tr")).toHaveCount(
      usersTableConfig.pageSize
    )
    await expectPageNumber(page, 1)
    expect(requests).toHaveLength(2)
  } finally {
    page.off("request", recordRequest)
    await page.clock.resume()
  }
}
