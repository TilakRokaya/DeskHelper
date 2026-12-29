import { inferAdditionalFields } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'
import type { Role } from 'shared'

const roles: Role[] = ['ADMIN', 'AGENT']

// No baseURL: requests go to /api/auth on the page's own origin
export const authClient = createAuthClient({
  // Types only: must match additionalFields in server/src/auth.ts
  plugins: [inferAdditionalFields({ user: { role: { type: roles, input: false } } })],
})
