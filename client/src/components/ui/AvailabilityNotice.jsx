import { cn } from '../../lib/cn.js'
import { slotLabel } from '../../lib/reservation.js'
import { Icon } from './Icon.jsx'

const STYLES = {
  idle: 'bg-surface-container text-on-surface-variant',
  checking: 'bg-surface-container text-on-surface-variant',
  available: 'bg-success-container text-on-success-container',
  unavailable: 'bg-error-container text-on-error-container',
}

const ICONS = {
  idle: 'event',
  checking: 'hourglass_empty',
  available: 'event_available',
  unavailable: 'event_busy',
}

export function AvailabilityNotice({ availability, time, className }) {
  const status = availability.status
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-start gap-2.5 rounded-base px-4 py-3 text-body-sm',
        STYLES[status],
        className,
      )}
    >
      <Icon name={ICONS[status]} size={18} className="mt-0.5 shrink-0" />
      <span>
        {status === 'available'
          ? `Table ${availability.table?.number} (${availability.table?.seats} seats) is available at ${slotLabel(time)}.`
          : availability.message}
      </span>
    </div>
  )
}
