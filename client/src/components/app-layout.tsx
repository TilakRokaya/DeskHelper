import { Navigate, Outlet } from 'react-router'
import { Navbar } from '@/components/navbar'
import { authClient } from '@/lib/auth-client'

/** Wraps every signed-in page. Signed-out visitors go to the login page. */
export function AppLayout() {
  const { data: session } = authClient.useSession()

  if (!session) return <Navigate to="/login" replace />

  return (
    <>
      <Navbar userName={session.user.name} isAdmin={session.user.role === 'ADMIN'} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </>
  )
}
