import { localizeHref } from "@workspace/i18n/runtime"
import * as messages from "@workspace/i18n/messages"
import { expect as browserExpect } from "@playwright/test"
import { expect } from "vitest"
import { latestMailUrl, origin, password } from "../../support/auth.harness.js"
import { publicUrl, testLocale } from "../support/locale.js"
import type { Page } from "@playwright/test"

const browserEmail = "browser@example.test"
const userName = "Élodie"
const resetPassword = "Browser-New-Password-2026!"

export async function checkSignupPage(page: Page) {
  const browserErrors: Array<string> = []
  page.on("pageerror", (error) => {
    browserErrors.push(error.message)
  })
  await page.goto(publicUrl("/sign-up"))
  await browserExpect(
    page.getByLabel(messages.name_label({}, { locale: testLocale }), {
      exact: true,
    })
  ).toBeEnabled()
  expect(browserErrors).toEqual([])
  await browserExpect(page.locator("html")).toHaveAttribute("lang", testLocale)
  await browserExpect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow"
  )
  await browserExpect(
    page.getByRole("region", {
      name: messages.sign_up_title({}, { locale: testLocale }),
    })
  ).toBeVisible()
  await page.screenshot({
    path: `../../output/playwright/${testLocale}/auth-inscription-mobile.png`,
    fullPage: true,
  })
}

async function checkPasswordVisibility(page: Page) {
  const passwordInput = page.getByLabel(
    messages.password_label({}, { locale: testLocale }),
    {
      exact: true,
    }
  )
  await passwordInput.fill(password)
  await browserExpect(passwordInput).toHaveAttribute("type", "password")
  const showPasswordButton = page.getByRole("button", {
    name: messages.password_show({}, { locale: testLocale }),
  })
  await browserExpect(showPasswordButton).toHaveAttribute(
    "aria-controls",
    (await passwordInput.getAttribute("id")) ?? ""
  )
  await showPasswordButton.click()
  await browserExpect(passwordInput).toHaveAttribute("type", "text")
  await browserExpect(passwordInput).toHaveValue(password)
  await page
    .getByRole("button", {
      name: messages.password_hide({}, { locale: testLocale }),
    })
    .click()
  await browserExpect(passwordInput).toHaveAttribute("type", "password")
}

export async function signUpAndVerify(page: Page) {
  await page
    .getByLabel(messages.name_label({}, { locale: testLocale }), {
      exact: true,
    })
    .fill(userName)
  await page
    .getByLabel(messages.email_label({}, { locale: testLocale }))
    .fill(browserEmail)
  await checkPasswordVisibility(page)
  await page
    .getByRole("button", {
      name: messages.sign_up({}, { locale: testLocale }),
    })
    .click()
  await browserExpect(page).toHaveURL(publicUrl("/verify-email"))
  await page.goto(await latestMailUrl())
  await browserExpect(
    page.getByRole("heading", {
      name: messages.verification_complete({}, { locale: testLocale }),
    })
  ).toBeVisible()
  await page
    .getByRole("link", {
      name: messages.back_sign_in({}, { locale: testLocale }),
    })
    .click()
}

async function expectDashboard(page: Page) {
  await browserExpect(
    page.getByRole("heading", {
      name: messages.welcome({ name: userName }, { locale: testLocale }),
    })
  ).toBeVisible()
}

export async function signIn(page: Page, credential: string) {
  await page
    .getByLabel(messages.email_label({}, { locale: testLocale }))
    .fill(browserEmail)
  await page
    .getByLabel(messages.password_label({}, { locale: testLocale }), {
      exact: true,
    })
    .fill(credential)
  await page
    .getByRole("button", {
      name: messages.sign_in({}, { locale: testLocale }),
    })
    .click()
  await expectDashboard(page)
}

async function expectSignInUrl(page: Page) {
  await browserExpect(page).toHaveURL(
    (url) =>
      url.origin === origin &&
      url.pathname === localizeHref("/sign-in", { locale: testLocale }) &&
      (url.search === "" || url.searchParams.get("redirect") === "/")
  )
}

export async function checkSignOutRecovery(page: Page) {
  const signOut = page.getByRole("button", {
    name: messages.sign_out({}, { locale: testLocale }),
  })
  await page.route("**/api/auth/sign-out", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ code: "SERVICE_UNAVAILABLE" }),
    })
  )
  try {
    await signOut.click()
    await expectDashboard(page)
    await browserExpect(
      page.locator("[data-sonner-toast][data-type='error']")
    ).toHaveCount(1)
  } finally {
    await page.unroute("**/api/auth/sign-out")
  }
  await signOut.click()
  await expectSignInUrl(page)
  await page.screenshot({
    path: `../../output/playwright/${testLocale}/auth-connexion-mobile.png`,
    fullPage: true,
  })
}

async function requestPasswordReset(page: Page) {
  await page
    .getByRole("link", {
      name: messages.forgot_password({}, { locale: testLocale }),
    })
    .click()
  await browserExpect(page).toHaveURL(publicUrl("/forgot-password"))
  await browserExpect(
    page.getByRole("heading", {
      name: messages.forgot_title({}, { locale: testLocale }),
    })
  ).toBeVisible()
  await page
    .getByLabel(messages.email_label({}, { locale: testLocale }))
    .fill(browserEmail)
  await page
    .getByRole("button", {
      name: messages.send_reset({}, { locale: testLocale }),
    })
    .click()
  await browserExpect(page.locator("main")).toContainText(
    messages.email_request_received({}, { locale: testLocale })
  )
}

export async function resetPasswordAndSignIn(page: Page) {
  await requestPasswordReset(page)
  await page.goto(await latestMailUrl())
  await page
    .getByLabel(messages.new_password_label({}, { locale: testLocale }), {
      exact: true,
    })
    .fill(resetPassword)
  await page
    .getByLabel(messages.confirm_password_label({}, { locale: testLocale }))
    .fill(resetPassword)
  await page
    .getByRole("button", {
      name: messages.reset_submit({}, { locale: testLocale }),
    })
    .click()
  await expectSignInUrl(page)
  const popoverColor = await page
    .locator("html")
    .evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--popover").trim()
    )
  await browserExpect(page.locator("[data-sonner-toaster]")).toHaveCSS(
    "--normal-bg",
    popoverColor
  )
  await signIn(page, resetPassword)
}
