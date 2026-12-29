import { expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test'
import type { Credentials, TestUser } from './fixtures.ts'

/** Fills in and submits the login form, without waiting for the result. */
export async function submitLogin(page: Page, { email, password }: Credentials) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Signs in through the login page and waits for the home page. */
export async function signIn(page: Page, user: TestUser) {
  await page.goto('/login')
  await submitLogin(page, user)
  await expectHomePage(page, user)
}

/** Signs out from the navbar and waits for the login page. */
export async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expectLoginPage(page)
}

/** Checks that `user` is signed in and on the home page. */
export async function expectHomePage(page: Page, user: TestUser) {
  // The name comes first: until the session has loaded, a redirect to the login page could still follow
  await expect(page.getByRole('banner').getByText(user.name, { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Welcome to the homepage' })).toBeVisible()
  await expect(page).toHaveURL('/')
}

export async function expectLoginPage(page: Page) {
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { name: 'Sign in to Helpdesk' })).toBeVisible()
}

/** Checks that the login page shows exactly these errors. */
export async function expectLoginErrors(page: Page, ...errors: string[]) {
  await expect(page.getByRole('alert')).toHaveText(errors)
  await expect(page).toHaveURL('/login')
}

/** The browser's cookies as a Cookie header, to send with `request`, which has none of its own. */
export async function cookieHeader(context: BrowserContext) {
  const cookies = await context.cookies()
  return cookies.map(({ name, value }) => `${name}=${value}`).join('; ')
}

/**
 * Asks the API who is signed in. `page.request` sends the page's cookies. `request` sends only `Cookie`
 * and keeps none, so a refusal cannot be caused by an earlier response clearing them.
 */
export async function getMe(request: APIRequestContext, Cookie?: string) {
  const response = await request.get('/api/me', { headers: Cookie ? { Cookie } : {} })
  const { user } = await response.json()
  return { status: response.status(), user }
}
