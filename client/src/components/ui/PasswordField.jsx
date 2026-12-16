import { useState } from 'react'
import { cn } from '../../lib/cn.js'
import { Input } from './Form.jsx'
import { IconButton } from './IconButton.jsx'

/**
 * Password input with a show/hide toggle. Mirrors `Field`'s label, required
 * marker and hint/error wiring so auth forms stay accessible.
 */
export function PasswordField({
  id,
  label,
  aside,
  hint,
  error,
  required = false,
  className,
  ...props
}) {
  const [visible, setVisible] = useState(false)
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="font-label text-label-lg text-on-surface">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-error">
              *
            </span>
          ) : null}
        </label>
        {aside}
      </div>

      <div className="relative">
        <Input
          {...props}
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          aria-describedby={describedBy}
          invalid={Boolean(error)}
          className="pr-11"
        />
        <IconButton
          icon={visible ? 'visibility_off' : 'visibility'}
          label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          variant="ghost"
          size="sm"
          onClick={() => setVisible((current) => !current)}
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
        />
      </div>

      {error ? (
        <p id={`${id}-error`} className="text-body-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-body-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
