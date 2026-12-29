export interface HealthResponse {
  status: 'ok'
}

/** Matches the `Role` enum in the Prisma schema. */
export type Role = 'ADMIN' | 'AGENT'

/** The signed-in user, from `GET /api/me`. */
export interface MeResponse {
  user: {
    id: string
    name: string
    email: string
    role: Role
  }
}
