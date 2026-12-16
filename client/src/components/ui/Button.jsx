import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary/90',
  secondary: 'bg-secondary text-on-secondary hover:bg-secondary/90',
  outline:
    'border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
  ghost: 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
  danger: 'bg-error text-on-error hover:bg-error/90',
}

const SIZES = {
  sm: 'h-11 gap-1.5 px-3 sm:h-9',
  md: 'h-10 gap-2 px-4',
}

export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'start',
  type,
  className,
  children,
  ...props
}) {
  return (
    <Component
      type={Component === 'button' ? (type ?? 'button') : type}
      className={cn(
        'inline-flex items-center justify-center rounded-base font-label whitespace-nowrap transition-colors motion-state',
        'focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {icon && iconPosition === 'start' ? <Icon name={icon} size={18} /> : null}
      {children}
      {icon && iconPosition === 'end' ? <Icon name={icon} size={18} /> : null}
    </Component>
  )
}
