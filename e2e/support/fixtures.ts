import { randomUUID } from 'node:crypto'
import { test as base, expect } from '@playwright/test'
import { openDatabase, type Database } from './database.ts'
import { adminEmail, adminPassword, clientOrigin } from './test-env.ts'

export { expect }

export type Credentials = { email: string; password: string }
export type TestUser = Credentials & { name: string }

type TestFixtures = {
  /** The seeded admin. Shared by all tests, so never change it. */
  admin: TestUser
  /** An agent that only this test uses. */
  agent: TestUser
  /** An address with no account. */
  unusedEmail: string
}

export const test = base.extend<TestFixtures, { database: Database }>({
  database: [
    async ({}, use) => {
      const database = await openDatabase()
      await use(database)
      await database.close()
    },
    { scope: 'worker' },
  ],

  admin: async ({ context }, use) => {
    await use({ name: 'Admin', email: adminEmail, password: adminPassword })
    // The admin is never deleted, so end the browser's session or it would stay in the database
    const response = await context.request.post('/api/auth/sign-out', { headers: { Origin: clientOrigin }, data: {} })
    expect(response.ok()).toBe(true)
  },

  agent: async ({ database }, use) => {
    const agent = await database.createAgent()
    await use(agent)
    await database.deleteUser(agent.email)
  },

  unusedEmail: async ({ database }, use) => {
    const email = `unused-${randomUUID()}@example.com`
    await use(email)
    // In case the app wrongly created an account for it
    await database.deleteUser(email)
  },
})
