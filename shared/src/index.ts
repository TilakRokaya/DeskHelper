export interface HealthResponse {
  status: 'ok'
}

/** The signed-in user, from `GET /api/me`. */
export interface MeResponse {
  user: {
    id: string
    name: string
    email: string
  }
}
