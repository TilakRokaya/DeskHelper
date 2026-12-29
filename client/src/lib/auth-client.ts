import { createAuthClient } from 'better-auth/react'

// No baseURL: requests go to /api/auth on the page's own origin
export const authClient = createAuthClient()
