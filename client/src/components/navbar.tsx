import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'

export function Navbar({ userName }: { userName: string }) {
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSignOut() {
    setIsSigningOut(true)
    setFailed(false)
    try {
      // On success the session clears and AppLayout redirects to the login page
      const { error } = await authClient.signOut()
      setFailed(Boolean(error))
    } catch {
      setFailed(true)
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <header className="border-b">
      <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Link to="/" className="font-semibold">
          Helpdesk
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              Could not sign out. Try again.
            </p>
          )}
          <span className="truncate text-sm">{userName}</span>
          <Button variant="outline" onClick={handleSignOut} disabled={isSigningOut}>
            Sign out
          </Button>
        </div>
      </nav>
    </header>
  )
}
