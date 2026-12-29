import { expect, test } from '../support/fixtures.ts'
import {
  cookieHeader,
  expectHomePage,
  expectLoginErrors,
  expectLoginPage,
  getMe,
  signIn,
  signOut,
  submitLogin,
} from '../support/helpers.ts'
import { clientOrigin } from '../support/test-env.ts'

const SIGN_IN_API = '**/api/auth/sign-in/email'
const SIGN_OUT_API = '**/api/auth/sign-out'
const SESSION_API = '**/api/auth/get-session'

test.describe('signed out', () => {
  for (const path of ['/', '/user', '/abc']) {
    test(`a visitor to ${path} is sent to the login page`, async ({ page }) => {
      await page.goto(path)

      await expectLoginPage(page)
    })
  }

  test('the API refuses to say who the user is', async ({ request }) => {
    expect((await getMe(request)).status).toBe(401)
  })

  test('public sign-up is refused and creates no account', async ({ request, database, unusedEmail }) => {
    const response = await request.post('/api/auth/sign-up/email', {
      headers: { Origin: clientOrigin },
      data: { name: 'Visitor', email: unusedEmail, password: 'a-long-enough-password' },
    })

    expect(response.status()).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED' })
    expect(await database.countUsers(unusedEmail)).toBe(0)
  })
})

test.describe('signing in', () => {
  test('the admin reaches the home page and stays signed in after a reload', async ({ page, admin }) => {
    await signIn(page, admin)

    await page.reload()

    await expectHomePage(page, admin)
  })

  test('a signed-in user who opens the login page is sent to the home page', async ({ page, agent }) => {
    await signIn(page, agent)

    await page.goto('/login')

    await expectHomePage(page, agent)
  })

  test('a signed-in user who opens an unknown address is sent to the home page', async ({ page, agent }) => {
    await signIn(page, agent)

    await page.goto('/abc')

    await expectHomePage(page, agent)
  })

  test('the form keeps what was typed when the window regains focus', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('someone@example.com')
    await page.getByLabel('Password').fill('half-typed')

    // Playwright keeps every page visible, so send the event that Better Auth listens for.
    // It ignores a second one within 5 seconds, so this must stay the only one
    const refetch = page.waitForResponse(SESSION_API)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(await (await refetch).json()).toBeNull()

    await expect(page.getByLabel('Email')).toHaveValue('someone@example.com')
    await expect(page.getByLabel('Password')).toHaveValue('half-typed')
  })

  test('a wrong password and an unknown email give the same error', async ({ page, agent, unusedEmail }) => {
    const responses = []

    for (const email of [agent.email, unusedEmail]) {
      // A fresh page, so the previous error cannot satisfy the checks below
      await page.goto('/login')
      const responsePromise = page.waitForResponse(SIGN_IN_API)
      await submitLogin(page, { email, password: 'not-the-password' })
      const response = await responsePromise

      await expectLoginErrors(page, 'Invalid email or password')
      responses.push({ status: response.status(), body: await response.json() })
    }

    // The API must not reveal which emails have accounts either
    expect(responses[0]?.status).toBe(401)
    expect(responses[1]).toEqual(responses[0])
  })

  test('empty fields show what to enter', async ({ page }) => {
    await page.goto('/login')

    await page.getByRole('button', { name: 'Sign in' }).click()

    await expectLoginErrors(page, 'Enter a valid email address', 'Enter your password')
  })

  test('an invalid email shows an error for that field only', async ({ page }) => {
    await page.goto('/login')

    await submitLogin(page, { email: 'not-an-email', password: 'any-password' })

    await expectLoginErrors(page, 'Enter a valid email address')
  })

  test('a server failure shows a generic error without its details', async ({ page }) => {
    await page.route(SIGN_IN_API, (route) =>
      route.fulfill({ status: 500, json: { message: 'connection to the database failed' } }),
    )
    await page.goto('/login')

    await submitLogin(page, { email: 'someone@example.com', password: 'any-password' })

    await expectLoginErrors(page, 'Could not sign in. Check your connection and try again.')
  })
})

test('signing out protects the app again and ends the session on the server', async ({
  page,
  context,
  request,
  agent,
}) => {
  await signIn(page, agent)
  const Cookie = await cookieHeader(context)
  // This proves the copied cookie works before signing out
  expect(await getMe(request, Cookie)).toMatchObject({ status: 200, user: { email: agent.email } })

  await signOut(page)

  await page.goto('/')
  await expectLoginPage(page)
  expect((await getMe(request, Cookie)).status).toBe(401)
})

test('a failed sign-out shows an error and the user stays signed in', async ({ page, agent }) => {
  await signIn(page, agent)
  await page.route(SIGN_OUT_API, (route) => route.fulfill({ status: 500, json: { message: 'database error' } }))

  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(page.getByRole('alert')).toHaveText('Could not sign out. Try again.')
  await expect(page).toHaveURL('/')
  await page.reload()
  await expectHomePage(page, agent)
})
