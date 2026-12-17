import { cn } from '../../lib/cn.js'

export function Tabs({ items, value, onChange, label, className }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'inline-flex flex-wrap gap-1 rounded-md border border-outline bg-surface-container-low p-1',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.value)}
            className={cn(
              'rounded-base px-3 py-1.5 font-label text-label-lg transition-colors motion-state',
              'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1',
              selected
                ? 'bg-surface-container-lowest text-on-surface shadow-card'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

export function Avatar({ name, src, size = 'md', className }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  const sizeClass =
    size === 'sm' ? 'size-8 text-label-md' : size === 'lg' ? 'size-12 text-title-md' : 'size-10 text-label-lg'

  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        className={cn('inline-block shrink-0 rounded-full object-cover', sizeClass, className)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-on-primary-container',
        sizeClass,
        className,
      )}
    >
      {initials}
    </span>
  )
}

export function Progress({ value, tone = 'secondary', label }) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container"
    >
      <div
        className={cn(
          'h-full rounded-full',
          tone === 'secondary' ? 'bg-secondary' : tone === 'warning' ? 'bg-warning' : 'bg-primary',
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export function Pagination({ page, pageCount, onChange, className }) {
  if (pageCount <= 1) return null

  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-between gap-3', className)}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="inline-flex h-9 items-center gap-1 rounded-base border border-outline px-3 font-label text-label-md text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50"
      >
        Previous
      </button>
      <p className="font-label text-label-md text-on-surface-variant tabular-nums">
        Page {page} of {pageCount}
      </p>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        className="inline-flex h-9 items-center gap-1 rounded-base border border-outline px-3 font-label text-label-md text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50"
      >
        Next
      </button>
    </nav>
  )
}
