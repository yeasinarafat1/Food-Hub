import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

const VIEWS = [
  { value: 'grid', label: 'Grid', icon: 'grid_view' },
  { value: 'list', label: 'List', icon: 'view_list' },
]

/** Grid/list switch for card collections. */
export function ViewToggle({ value, onChange, label = 'View mode', className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-1 rounded-base border border-outline bg-surface p-1', className)}
    >
      {VIEWS.map((view) => {
        const active = view.value === value
        return (
          <button
            key={view.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(view.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-label text-label-md transition-colors motion-state',
              'focus-visible:ring-2 focus-visible:ring-primary',
              active
                ? 'bg-surface-container-lowest text-primary shadow-card'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            <Icon name={view.icon} size={18} />
            {view.label}
          </button>
        )
      })}
    </div>
  )
}
