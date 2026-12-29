import { Navigate, Outlet } from 'react-router'
import { authClient } from '@/lib/auth-client'

/** Wraps admin-only pages, inside AppLayout. Everyone else goes to the home page. */
export function AdminRoute() {
  const { data: session } = authClient.useSession()

  if (session?.user.role !== 'ADMIN') return <Navigate to="/" replace />

  return <Outlet />
}
