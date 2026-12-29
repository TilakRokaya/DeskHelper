import { expect, test } from '../support/fixtures.ts'
import { expectHomePage, getMe, signIn } from '../support/helpers.ts'
import { clientOrigin } from '../support/test-env.ts'

test('the admin can open the users page from the navbar or directly', async ({ page, admin }) => {
  await signIn(page, admin)

  await page.getByRole('link', { name: 'Users' }).click()
  await expect(page).toHaveURL('/user')
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible()

  await page.goto('/user')
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible()
  await expect(page).toHaveURL('/user')
})

test('an agent has no users link and is sent from the users page to the home page', async ({ page, agent }) => {
  await signIn(page, agent)
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0)

  await page.goto('/user')

  await expectHomePage(page, agent)
  await expect(page.getByRole('heading', { name: 'Users' })).toHaveCount(0)
})

test('an agent cannot make themselves an admin', async ({ page, agent, database }) => {
  await signIn(page, agent)
  // page.request shares the page's cookies
  const updateUser = (data: object) =>
    page.request.post('/api/auth/update-user', { headers: { Origin: clientOrigin }, data })

  const refused = await updateUser({ name: 'Promoted agent', role: 'ADMIN' })

  expect(refused.status()).toBe(400)
  expect(await refused.json()).toMatchObject({ code: 'FIELD_NOT_ALLOWED' })
  expect(await database.getRole(agent.email)).toBe('AGENT')
  expect((await getMe(page.request)).user).toMatchObject({ email: agent.email, name: agent.name, role: 'AGENT' })

  // The same request without the role works, so the role is what was refused
  const allowed = await updateUser({ name: 'Renamed agent' })
  expect(allowed.status()).toBe(200)
  expect(await database.getRole(agent.email)).toBe('AGENT')
  expect((await getMe(page.request)).user).toMatchObject({ email: agent.email, name: 'Renamed agent', role: 'AGENT' })
})
