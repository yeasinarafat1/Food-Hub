import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

const TREND_TONES = {
  up: 'bg-success-container text-on-success-container',
  down: 'bg-error-container text-on-error-container',
  flat: 'bg-surface-container-low text-on-surface-variant',
}

export function StatCard({ label, value, icon, trend, caption, className }) {
  return (
    <article
      className={cn(
        'flex h-full flex-col justify-between gap-3 rounded-md border border-outline bg-surface-container-lowest p-5 shadow-card',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="font-label text-label-lg text-on-surface-variant">{label}</h2>
        {icon ? (
          <span className="flex size-9 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
            <Icon name={icon} size={20} />
          </span>
        ) : null}
      </header>

      <p className="text-headline-md text-on-surface tabular-nums">{value}</p>

      <div className="flex flex-wrap items-center gap-2">
        {trend ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-label-sm tabular-nums',
              TREND_TONES[trend.direction],
            )}
          >
            <Icon
              name={trend.direction === 'down' ? 'trending_down' : trend.direction === 'flat' ? 'trending_flat' : 'trending_up'}
              size={14}
            />
            {trend.value}
          </span>
        ) : null}
        {caption ? <span className="text-body-sm text-on-surface-variant">{caption}</span> : null}
      </div>
    </article>
  )
}

export function EmptyState({ icon = 'inbox', title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="text-title-lg text-on-surface">{title}</h3>
      {description ? (
        <p className="max-w-sm text-body-md text-on-surface-variant">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
