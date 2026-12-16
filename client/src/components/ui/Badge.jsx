import { cn } from '../../lib/cn.js'

const TONES = {
  neutral: 'bg-surface-container-low text-on-surface-variant',
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-error-container text-on-error-container',
  info: 'bg-info-container text-on-info-container',
}

const DOTS = {
  neutral: 'bg-muted',
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  info: 'bg-info',
}

export function Badge({ tone = 'neutral', dot = false, className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-label-md whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {dot ? (
        <span aria-hidden="true" className={cn('size-1.5 rounded-full', DOTS[tone])} />
      ) : null}
      {children}
    </span>
  )
}

export function BadgeNumeric({ value, tone = 'error', label, className }) {
  const tones = {
    error: 'bg-error text-on-error',
    primary: 'bg-primary text-on-primary',
    secondary: 'bg-secondary text-on-secondary',
  }

  return (
    <span
      className={cn(
        'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-label text-label-sm tabular-nums',
        tones[tone],
        className,
      )}
      aria-label={label ? `${label}: ${value}` : undefined}
      role={label ? 'status' : undefined}
    >
      {value}
    </span>
  )
}
