import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

const VARIANTS = {
  outline:
    'border border-outline bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
  ghost: 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
  primary: 'bg-primary text-on-primary hover:bg-primary/90',
  danger: 'border border-outline text-error hover:bg-error-container',
}

export function IconButton({
  icon,
  label,
  variant = 'outline',
  size = 'md',
  className,
  ...props
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-base transition-colors motion-state',
        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        size === 'sm' ? 'size-8' : 'size-10',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      <Icon name={icon} size={size === 'sm' ? 18 : 20} />
    </button>
  )
}
