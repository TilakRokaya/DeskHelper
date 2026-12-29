import type { NextFunction, Request, Response } from 'express'

/** Private header that carries the client's address to Better Auth, which can only read it from a header. */
export const CLIENT_IP_HEADER = 'x-helpdesk-client-ip'

const proxyHeader = process.env.TRUSTED_IP_HEADER?.trim().toLowerCase()

/**
 * Sets the address that login rate limiting counts by. Always replaces what the client sent, so it cannot be faked.
 * Uses the proxy's header when TRUSTED_IP_HEADER is set, otherwise the address of the connection itself.
 */
export function setClientIp(req: Request, _res: Response, next: NextFunction) {
  const ip = (proxyHeader && req.headers[proxyHeader]) || req.socket.remoteAddress
  if (ip) req.headers[CLIENT_IP_HEADER] = ip
  else delete req.headers[CLIENT_IP_HEADER]
  next()
}
