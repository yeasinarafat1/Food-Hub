import { cn } from '../../lib/cn.js'

const BASE_CONTROL =
  'w-full rounded-base border border-outline bg-surface px-3 py-2 font-body text-body-md text-on-surface placeholder:text-muted transition-colors motion-state focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-container-low disabled:text-muted'

export function Field({
  id,
  label,
  hint,
  error,
  required = false,
  className,
  children,
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="font-label text-label-lg text-on-surface">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-error">
            *
          </span>
        ) : null}
      </label>
      {children({ id, 'aria-describedby': describedBy, invalid: Boolean(error) })}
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

export function Input({ className, invalid, ...props }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(BASE_CONTROL, invalid && 'border-error focus:border-error focus:ring-error', className)}
      {...props}
    />
  )
}

export function Select({ className, invalid, children, ...props }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(BASE_CONTROL, 'cursor-pointer pr-8', invalid && 'border-error', className)}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ className, invalid, rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(BASE_CONTROL, 'resize-y', invalid && 'border-error', className)}
      {...props}
    />
  )
}

export function Checkbox({ id, label, className, align = 'center', ...props }) {
  const startAligned = align === 'start'

  return (
    <div className={cn('flex gap-2', startAligned ? 'items-start' : 'items-center', className)}>
      <input
        id={id}
        type="checkbox"
        className={cn(
          'size-4 rounded-sm border-outline text-primary accent-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1',
          startAligned && 'mt-1 shrink-0',
        )}
        {...props}
      />
      {label ? (
        <label htmlFor={id} className="text-body-md text-on-surface-variant">
          {label}
        </label>
      ) : null}
    </div>
  )
}

export function Switch({ id, label, className, ...props }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <label className="relative inline-flex cursor-pointer items-center">
        <input id={id} type="checkbox" role="switch" className="peer sr-only" {...props} />
        <span
          aria-hidden="true"
          className="h-5 w-9 rounded-full bg-surface-container transition-colors motion-state peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2"
        />
        <span
          aria-hidden="true"
          className="absolute top-0.5 left-0.5 size-4 rounded-full bg-surface-container-lowest shadow-sm transition-transform motion-state peer-checked:translate-x-4"
        />
      </label>
      {label ? (
        <label htmlFor={id} className="text-body-md text-on-surface">
          {label}
        </label>
      ) : null}
    </div>
  )
}
