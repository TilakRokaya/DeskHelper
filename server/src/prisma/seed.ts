
import { randomUUID } from 'node:crypto'
import { auth } from '../auth.ts'
import { db } from './db.ts'

/** Creates the first user. Written directly because `disableSignUp` also blocks the server-side sign-up API. */
async function seed() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env.')
  if (password.length < 8) throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters.')

  if (await db.user.findUnique({ where: { email } })) {
    console.log(`User ${email} already exists, nothing to do`)
    return
  }

  const { password: hasher } = await auth.$context
  const id = randomUUID()
  await db.user.create({
    data: {
      id,
      name: 'Admin',
      email,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: 'credential',
          password: await hasher.hash(password),
        },
      },
    },
  })
  console.log(`Created user ${email}`)
}

try {
  await seed()
} finally {
  await db.$disconnect()
}
