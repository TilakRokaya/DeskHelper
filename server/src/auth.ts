import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { CLIENT_IP_HEADER } from './middleware/client-ip.ts'
import { db } from './prisma/db.ts'
import { Role } from './prisma/generated/enums.ts'

// BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: 'postgresql' }),
  trustedOrigins: [process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'],
  emailAndPassword: { enabled: true, disableSignUp: true },
  // Production only: development and browser tests sign in often. `bun run start` sets NODE_ENV
  rateLimit: { enabled: process.env.NODE_ENV === 'production' },
  // Set by setClientIp. The default, X-Forwarded-For, can be faked to get around the login rate limit
  advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
  user: {
    additionalFields: {
      // input: false stops users from setting their own role through the auth API
      role: { type: Object.values(Role), defaultValue: Role.AGENT, input: false },
    },
  },
})
