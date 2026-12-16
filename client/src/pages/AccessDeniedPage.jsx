import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button.jsx'
import { Icon } from '../components/ui/Icon.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { homeForRole } from '../lib/roles.js'

export function AccessDeniedPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    navigate('/', { replace: true })
    await logout()
    navigate('/signin', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-md border border-outline bg-surface-container-lowest p-8 text-center shadow-card">
        <span className="flex size-12 items-center justify-center rounded-full bg-error-container text-on-error-container">
          <Icon name="lock" size={24} />
        </span>
        <p className="font-label text-label-md tracking-wider text-on-surface-variant uppercase">
          Error 403
        </p>
        <h1 className="text-headline-md text-on-surface">Access denied</h1>
        <p className="text-body-md text-on-surface-variant">
          {user?.email
            ? `${user.email} does not have permission to open this page.`
            : 'Your account does not have permission to open this page.'}
        </p>
        <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Button as={Link} to={homeForRole(user?.role)}>
            {user?.role && user.role !== 'customer' ? 'Back to Dashboard' : 'Back to Home'}
          </Button>
          <Button variant="outline" onClick={handleSignOut}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )
}
