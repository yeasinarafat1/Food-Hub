import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { postLoginPath } from '../lib/roles.js'
import { AccessDeniedPage } from '../pages/AccessDeniedPage.jsx'

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div role="status" className="flex items-center gap-3 text-body-md text-on-surface-variant">
        <span
          aria-hidden="true"
          className="size-5 animate-spin rounded-full border-2 border-outline border-t-primary"
        />
        Loading your session…
      </div>
    </div>
  )
}

export function RequireAuth({ children }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen />
  if (status !== 'authenticated') {
    return (
      <Navigate
        to="/signin"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return children
}

export function RequireRole({ roles, children }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen />
  if (status !== 'authenticated') {
    return (
      <Navigate
        to="/signin"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  if (!roles.includes(user.role)) return <AccessDeniedPage />

  return children
}

export function GuestOnly({ children }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen />
  if (status === 'authenticated') {
    return <Navigate to={postLoginPath(user.role, location.state?.from)} replace />
  }

  return children
}
