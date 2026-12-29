import { randomUUID } from 'node:crypto'
import { testEnv } from './test-env.ts'

/**
 * Opens the test database with the server's own Prisma client and password hasher.
 * The settings must be in place first: db.ts reads DATABASE_URL as soon as it is imported.
 */
export async function openDatabase() {
  Object.assign(process.env, testEnv)
  const { db } = await import('../../server/src/prisma/db.ts')
  const { auth } = await import('../../server/src/auth.ts')

  return {
    /** Written directly, as in server/src/prisma/seed.ts, because public sign-up is disabled. */
    async createAgent() {
      const id = randomUUID()
      const agent = { id, name: `Agent ${id}`, email: `agent-${id}@example.com`, password: randomUUID() }
      const { password: hasher } = await auth.$context
      await db.user.create({
        data: {
          id,
          name: agent.name,
          email: agent.email,
          role: 'AGENT',
          accounts: {
            create: {
              id: randomUUID(),
              accountId: id,
              providerId: 'credential',
              password: await hasher.hash(agent.password),
            },
          },
        },
      })
      return agent
    },
    countUsers: (email: string) => db.user.count({ where: { email } }),
    async getRole(email: string) {
      const { role } = await db.user.findUniqueOrThrow({ where: { email }, select: { role: true } })
      return role
    },
    countSessions: (email: string) => db.session.count({ where: { user: { email } } }),
    /** Moves the end of the user's sessions into the past. Returns how many there were. */
    async expireSessions(email: string) {
      const expiresAt = new Date(Date.now() - 60_000)
      const { count } = await db.session.updateMany({ where: { user: { email } }, data: { expiresAt } })
      return count
    },
    /** Also deletes the user's sessions and accounts. Does nothing if there is no such user. */
    deleteUser: (email: string) => db.user.deleteMany({ where: { email } }),
    close: () => db.$disconnect(),
  }
}

export type Database = Awaited<ReturnType<typeof openDatabase>>
