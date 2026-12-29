import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from '@/components/app-layout'
import { authClient } from '@/lib/auth-client'
import { HomePage } from '@/pages/home'
import { LoginPage } from '@/pages/login'

function App() {
  const { isPending } = authClient.useSession()
  const [sessionChecked, setSessionChecked] = useState(false)

  // While signed out, isPending turns true again on every refetch (such as window focus).
  // Only wait for the first check, or the login form would unmount and lose what was typed
  if (!isPending && !sessionChecked) setSessionChecked(true)
  if (!sessionChecked) return null

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
