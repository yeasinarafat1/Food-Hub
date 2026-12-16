import { cn } from '../../lib/cn.js'

const VARIANTS = {
  elevated: 'border border-outline bg-surface-container-lowest shadow-card',
  flat: 'border border-outline bg-surface-container-low',
  interactive:
    'border border-outline bg-surface-container-lowest shadow-card transition-colors motion-state hover:border-outline-variant hover:bg-surface-container-low',
}

export function Card({
  as: Component = 'div',
  variant = 'elevated',
  className,
  children,
  ...props
}) {
  return (
    <Component className={cn('rounded-md', VARIANTS[variant], className)} {...props}>
      {children}
    </Component>
  )
}

export function CardHeader({ title, id, description, action, className }) {
  return (
    <header className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-title-lg text-on-surface">
          {title}
        </h2>
        {description ? (
          <p className="text-body-sm text-on-surface-variant">{description}</p>
        ) : null}
      </div>
      {action}
    </header>
  )
}
