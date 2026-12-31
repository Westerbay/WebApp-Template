import { spawn } from "node:child_process"
import { setTimeout as delay } from "node:timers/promises"
import { schema } from "@workspace/database"
import { chromium } from "@playwright/test"
import { expect, it } from "vitest"
import { api, database, password, webPort } from "../support/auth.harness.js"
import {
  checkSignOutRecovery,
  checkSignupPage,
  resetPasswordAndSignIn,
  signIn,
  signUpAndVerify,
} from "./journeys/auth.js"
import { checkUsersPagination, checkUsersSearch } from "./journeys/users.js"
import { publicUrl, testLocale } from "./support/locale.js"
import type { Page } from "@playwright/test"
import type { ChildProcess } from "node:child_process"

function startTestWebServer() {
  return spawn(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "--config",
      "vite.e2e.config.ts",
      "--port",
      String(webPort),
    ],
    {
      cwd: "../web",
      env: { ...process.env, VITE_API_URL: api },
      stdio: "ignore",
    }
  )
}

async function waitForWebServer(web: ChildProcess) {
  let ready = false
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      ready = (await fetch(publicUrl("/sign-in"))).ok
    } catch {
      /* The owned Vite process is still starting. */
    }
    if (ready) break
    if (web.exitCode !== null)
      throw new Error("Test web server exited before startup")
    await delay(200)
  }
  expect(ready).toBe(true)
}

it("completes localized signup, verification, reset and logout in a mobile browser", async () => {
  await database.db
    .update(schema.rateLimit)
    .set({ lastRequest: Date.now() - 60000 })
  const browser = await chromium.launch()
  const web = startTestWebServer()
  let page: Page | undefined
  try {
    await waitForWebServer(web)
    page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await checkSignupPage(page)
    await signUpAndVerify(page)
    await signIn(page, password)
    await checkUsersPagination(page)
    await checkUsersSearch(page)
    await page.screenshot({
      path: `../../output/playwright/${testLocale}/auth-home-mobile.png`,
      fullPage: true,
    })
    await checkSignOutRecovery(page)
    await resetPasswordAndSignIn(page)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true)
  } catch (error) {
    if (page) {
      try {
        await page.screenshot({
          path: `../../output/playwright/${testLocale}/auth-failure.png`,
          fullPage: true,
        })
      } catch (screenshotError) {
        throw new AggregateError(
          [error, screenshotError],
          "E2E failed and its failure screenshot could not be saved"
        )
      }
    }
    throw error
  } finally {
    await browser.close()
    web.kill("SIGTERM")
  }
}, 60000)
