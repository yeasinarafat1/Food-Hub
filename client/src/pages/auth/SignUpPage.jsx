import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button.jsx'
import { Checkbox, Field, Input } from '../../components/ui/Form.jsx'
import { PasswordField } from '../../components/ui/PasswordField.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'

export function SignUpPage() {
  const { message, show, dismiss } = useToast()

  function handleSubmit(event) {
    event.preventDefault()
    show('Demo only — your account was not created.')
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
        <Field id="signup-name" label="Full Name" required>
          {(props) => (
            <Input {...props} name="name" autoComplete="name" placeholder="Elena Rostova" required />
          )}
        </Field>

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

        <Button type="submit" className="mt-1 w-full">
          Create Account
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
