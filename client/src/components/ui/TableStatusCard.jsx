import { cn } from '../../lib/cn.js'

const STATUS_STYLES = {
  Available: 'border-secondary bg-secondary-container text-on-secondary-container',
  Occupied: 'border-error bg-error-container text-on-error-container',
  Reserved: 'border-warning bg-warning-container text-on-warning-container',
}

/** One tile on the dining floor plan. Clicking cycles its live status. */
export function TableStatusCard({ number, seats, status, onCycle }) {
  return (
    <button
      type="button"
      onClick={onCycle}
      title={`${number}: ${status} — click to change status`}
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-md border p-4 transition-colors motion-state',
        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        STATUS_STYLES[status],
      )}
    >
      <span className="text-headline-sm tabular-nums">{number}</span>
      <span className="text-body-sm tabular-nums">{seats} seats</span>
      <span className="font-label text-label-sm">{status}</span>
    </button>
  )
}
