import { expect, test } from '../support/fixtures.ts'
import { cookieHeader, expectLoginPage, getMe, signIn } from '../support/helpers.ts'

test('a session cookie with an altered signature is refused', async ({ page, context, request, agent }) => {
  await signIn(page, agent)
  const cookie = (await context.cookies()).find(({ name }) => name.endsWith('session_token'))
  if (!cookie) throw new Error('There is no session cookie')
  // The value is "token.signature". The token stays valid, so only the signature check can refuse it
  const value = decodeURIComponent(cookie.value)
  const start = value.lastIndexOf('.') + 1
  const altered = value.slice(0, start) + (value[start] === 'A' ? 'B' : 'A') + value.slice(start + 1)

  expect((await getMe(request, `${cookie.name}=${encodeURIComponent(value)}`)).status).toBe(200)
  expect((await getMe(request, `${cookie.name}=${encodeURIComponent(altered)}`)).status).toBe(401)
  // The session itself was still valid
  expect((await getMe(request, `${cookie.name}=${encodeURIComponent(value)}`)).status).toBe(200)
})

test('an expired session is refused', async ({ page, context, request, agent, database }) => {
  await signIn(page, agent)
  const Cookie = await cookieHeader(context)
  expect((await getMe(request, Cookie)).status).toBe(200)

  expect(await database.expireSessions(agent.email)).toBe(1)

  expect((await getMe(request, Cookie)).status).toBe(401)
})

test('a user deleted while signed in is refused and sent to the login page', async ({
  page,
  context,
  request,
  agent,
  database,
}) => {
  await signIn(page, agent)
  const Cookie = await cookieHeader(context)
  expect((await getMe(request, Cookie)).status).toBe(200)

  await database.deleteUser(agent.email)

  expect((await getMe(request, Cookie)).status).toBe(401)
  await page.goto('/')
  await expectLoginPage(page)
})
