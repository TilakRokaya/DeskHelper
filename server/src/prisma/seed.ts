import { randomUUID } from 'node:crypto'
import { auth } from '../auth.ts'
import { db } from './db.ts'
import { Role } from './generated/enums.ts'

/**
 * Creates the admin, or gives an existing user with that email the admin role. Never changes an existing password.
 * Written directly because `disableSignUp` also blocks the server-side sign-up API.
 */
async function seed() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env.')
  if (password.length < 8) throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters.')

  const existing = await db.user.findUnique({ where: { email } })
  if (existing) {
    if (existing.role === Role.ADMIN) {
      console.log(`Admin ${email} already exists, nothing to do`)
      return
    }
    await db.user.update({ where: { email }, data: { role: Role.ADMIN } })
    console.log(`Changed ${email} from ${existing.role} to ${Role.ADMIN}`)
    return
  }

  const { password: hasher } = await auth.$context
  const id = randomUUID()
  await db.user.create({
    data: {
      id,
      name: 'Admin',
      email,
      role: Role.ADMIN,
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
  console.log(`Created admin ${email}`)
}

try {
  await seed()
} finally {
  await db.$disconnect()
}
