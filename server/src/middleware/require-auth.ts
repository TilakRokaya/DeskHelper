import { fromNodeHeaders } from 'better-auth/node'
import type { NextFunction, Request, Response } from 'express'
import { auth } from '../auth.ts'

/** What `requireAuth` puts in `res.locals`. Type a protected handler's response as `Response<Body, AuthLocals>`. */
export type AuthLocals = typeof auth.$Infer.Session

/** Refuses the request with a 401 unless it carries a valid session cookie. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const { headers, response: session } = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
    returnHeaders: true,
  })

  // Reading a session can extend it. Pass the renewed cookie on, or the browser's copy expires early
  for (const cookie of headers.getSetCookie()) res.append('Set-Cookie', cookie)

  if (!session) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  res.locals.user = session.user
  res.locals.session = session.session
  next()
}
