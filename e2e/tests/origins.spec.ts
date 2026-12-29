import { expect, test } from '../support/fixtures.ts'
import { expectLoginPage, getMe, signIn } from '../support/helpers.ts'
import { clientOrigin } from '../support/test-env.ts'

const OTHER_SITE = 'http://other-site.example'

test('signing in from an untrusted origin is refused and starts no session', async ({ request, agent, database }) => {
  // `request` has no cookies, like a first visit
  const signInFrom = (Origin: string) =>
    request.post('/api/auth/sign-in/email', {
      headers: { Origin },
      data: { email: agent.email, password: agent.password },
    })

  const refused = await signInFrom(OTHER_SITE)

  expect(refused.status()).toBe(403)
  expect(await refused.json()).toMatchObject({ code: 'INVALID_ORIGIN' })
  expect(await database.countSessions(agent.email)).toBe(0)

  // The same request from the app works, so the origin is what was refused
  expect((await signInFrom(clientOrigin)).status()).toBe(200)
  expect(await database.countSessions(agent.email)).toBe(1)
})

test('a form on another site cannot sign a visitor in', async ({ page, agent, database }) => {
  // The sign-in API accepts plain forms, which browsers send to other sites without a CORS check
  await page.route(`${OTHER_SITE}/`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `
        <form method="post" action="${clientOrigin}/api/auth/sign-in/email">
          <input name="email" value="${agent.email}">
          <input name="password" value="${agent.password}">
          <button>Continue</button>
        </form>`,
    }),
  )
  await page.goto(OTHER_SITE)

  const responsePromise = page.waitForResponse('**/api/auth/sign-in/email')
  await page.getByRole('button', { name: 'Continue' }).click()
  const response = await responsePromise

  expect(response.status()).toBe(403)
  expect(await response.json()).toMatchObject({ code: 'CROSS_SITE_NAVIGATION_LOGIN_BLOCKED' })
  expect(await database.countSessions(agent.email)).toBe(0)
  await page.goto('/')
  await expectLoginPage(page)
})

test('signing out from an untrusted origin is refused and the session still works', async ({ page, agent }) => {
  await signIn(page, agent)
  // page.request shares the page's cookies. Better Auth only checks the origin of sign-out when there are some
  const signOutFrom = (Origin: string) => page.request.post('/api/auth/sign-out', { headers: { Origin }, data: {} })

  const refused = await signOutFrom(OTHER_SITE)

  expect(refused.status()).toBe(403)
  expect(await refused.json()).toMatchObject({ code: 'INVALID_ORIGIN' })
  expect((await getMe(page.request)).status).toBe(200)

  // The same request from the app works, so the origin is what was refused
  expect((await signOutFrom(clientOrigin)).status()).toBe(200)
  expect((await getMe(page.request)).status).toBe(401)
})
