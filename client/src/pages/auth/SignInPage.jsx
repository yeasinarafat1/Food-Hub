import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, Field, Input } from '../../components/ui/Form.jsx'
import { PasswordField } from '../../components/ui/PasswordField.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'

const STAFF_ROLES = ['admin', 'manager', 'staff']

function homeForRole(role) {
  return STAFF_ROLES.includes(role) ? '/admin/dashboard' : '/'
}

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

export function SignInPage() {
  const { message, show, dismiss } = useToast()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const data = new FormData(event.currentTarget)
    setError(null)
    setSubmitting(true)

    try {
      const user = await login({
        email: String(data.get('email') ?? '').trim(),
        password: String(data.get('password') ?? ''),
        remember: data.get('remember') === 'on',
      })
      navigate(homeForRole(user.role), { replace: true })
    } catch (submitError) {
      setError(errorMessage(submitError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-headline-lg text-on-surface">Sign in to FoodHub</h1>
        <p className="text-body-md text-on-surface-variant">
          Enter your credentials to access your account or staff portal.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-md border border-outline bg-surface-container-lowest p-6 shadow-card sm:p-8"
      >
        {error ? (
          <p
            role="alert"
            className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
          >
            {error}
          </p>
        ) : null}

        <Field id="signin-email" label="Email Address" required>
          {(props) => (
            <Input
              {...props}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="elena.rostova@mail.com"
              required
            />
          )}
        </Field>

        <PasswordField
          id="signin-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          aside={
            <button
              type="button"
              onClick={() => show('Demo only — password reset is not wired yet.')}
              className="rounded-base font-label text-label-md text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
            >
              Forgot password?
            </button>
          }
        />

        <Checkbox
          id="signin-remember"
          name="remember"
          label="Keep me signed in for 30 days"
          defaultChecked
        />

        <Button type="submit" className="w-full" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Signing in…' : 'Sign In'}
        </Button>

        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-outline" />
          <span className="px-3 font-label text-label-sm tracking-wider text-on-surface-variant uppercase">
            Or continue with
          </span>
          <div className="flex-1 border-t border-outline" />
        </div>

        <Button
          variant="outline"
          icon="passkey"
          className="w-full"
          onClick={() => show('Demo only — Google sign-in is not wired.')}
        >
          Continue with Google
        </Button>
      </form>

      <p className="text-center text-body-md text-on-surface-variant">
        New to FoodHub?
        <Link
          to="/signup"
          className="ml-1 rounded-base font-label text-label-lg text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
        >
          Create an account
        </Link>
      </p>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
