import { cn } from '../../lib/cn.js'

/**
 * Pill filters with optional counts, used for order statuses and list scopes.
 * `items`: [{ value, label, count? }]
 */
export function FilterChips({ items, value, onChange, label, className }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap items-center gap-2', className)}>
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full px-3.5 py-2 font-label text-label-md whitespace-nowrap transition-colors motion-state sm:min-h-10',
              'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
              active
                ? 'bg-primary text-on-primary'
                : 'border border-outline bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
            )}
          >
            {item.label}
            {typeof item.count === 'number' ? (
              <span className={cn('ml-1.5 tabular-nums', active ? 'text-on-primary/75' : 'text-muted')}>
                ({item.count})
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
