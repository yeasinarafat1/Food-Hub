import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

export function Brand({ inverted = false, subtitle, to = '/', className }) {
  return (
    <Link
      to={to}
      className={cn('flex items-center gap-3 rounded-base focus-visible:ring-2 focus-visible:ring-secondary', className)}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-base bg-secondary text-on-secondary">
        <Icon name="restaurant" size={22} />
      </span>
      <span className="flex flex-col leading-tight">
        <span className={cn('text-title-lg', inverted ? 'text-on-primary' : 'text-on-surface')}>FoodHub</span>
        {subtitle ? (
          <span
            className={cn(
              'font-label text-label-sm',
              inverted ? 'text-on-primary/70' : 'text-on-surface-variant',
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
