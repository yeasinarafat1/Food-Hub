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

export function SignUpPage() {
  const { message, dismiss } = useToast()
  const { register } = useAuth()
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
      const user = await register({
        first_name: String(data.get('first_name') ?? '').trim(),
        last_name: String(data.get('last_name') ?? '').trim(),
        email: String(data.get('email') ?? '').trim(),
        phone_number: String(data.get('phone') ?? '').replace(/[\s().-]/g, ''),
        password: String(data.get('password') ?? ''),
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
        <h1 className="text-headline-lg text-on-surface">Create your account</h1>
        <p className="text-body-md text-on-surface-variant">
          Start ordering online and reserving tables in under a minute.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-md border border-outline bg-surface-container-lowest p-6 shadow-card sm:p-8"
      >
        {error ? (
          <p
            role="alert"
            className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
          >
            {error}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="signup-first-name" label="First Name" required>
            {(props) => (
              <Input
                {...props}
                name="first_name"
                autoComplete="given-name"
                placeholder="Elena"
                minLength={3}
                required
              />
            )}
          </Field>

          <Field id="signup-last-name" label="Last Name" required>
            {(props) => (
              <Input
                {...props}
                name="last_name"
                autoComplete="family-name"
                placeholder="Rostova"
                minLength={3}
                required
              />
            )}
          </Field>
        </div>

        <Field id="signup-email" label="Email Address" required>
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

        <Field id="signup-phone" label="Phone Number" required>
          {(props) => (
            <Input
              {...props}
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+1 (555) 234-8910"
              required
            />
          )}
        </Field>

        <PasswordField
          id="signup-password"
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          minLength={8}
          hint="Minimum 8 characters."
          required
        />

        <Checkbox
          id="signup-terms"
          name="terms"
          label="I agree to FoodHub's Terms of Service and Privacy Policy."
          align="start"
          required
        />

        <Button type="submit" className="mt-1 w-full" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Creating account…' : 'Create Account'}
        </Button>
      </form>

      <p className="text-center text-body-md text-on-surface-variant">
        Already have an account?
        <Link
          to="/signin"
          className="ml-1 rounded-base font-label text-label-lg text-primary hover:underline focus-visible:ring-2 focus-visible:ring-primary"
        >
          Sign in
        </Link>
      </p>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
