import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

/** Category discovery tile that deep-links into the menu filter. */
export function CategoryCard({ label, icon, to, className }) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col overflow-hidden rounded-md border border-outline bg-surface-container-lowest transition-colors motion-state hover:border-outline-variant',
        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        className,
      )}
    >
      <span aria-hidden="true" className="flex h-32 items-center justify-center bg-primary-container">
        <Icon
          name={icon}
          size={36}
          className="text-primary/35 transition-transform motion-enter group-hover:scale-110"
        />
      </span>
      <span className="flex items-center justify-between gap-2 p-3.5">
        <span className="text-title-md text-on-surface">{label}</span>
        <Icon name="arrow_forward" size={16} className="text-primary" />
      </span>
    </Link>
  )
}
