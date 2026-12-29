import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { db } from './prisma/db.ts'

// BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: 'postgresql' }),
  trustedOrigins: [process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'],
  emailAndPassword: { enabled: true, disableSignUp: true },
})
