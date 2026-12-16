import { cn } from '../../lib/cn.js'
import { Icon } from './Icon.jsx'

/** Small quantity control shared by the cart lines and the dish dialog. */
export function QuantityStepper({ value, onChange, label, min = 1, max = 20, className }) {
  const buttonClass =
    'inline-flex size-8 items-center justify-center text-on-surface-variant transition-colors motion-state hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div
      role="group"
      aria-label={`Quantity for ${label}`}
      className={cn(
        'inline-flex items-center overflow-hidden rounded-base border border-outline bg-surface-container-lowest',
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Decrease quantity of ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className={buttonClass}
      >
        <Icon name="remove" size={16} />
      </button>
      <span aria-live="polite" className="w-8 text-center font-label text-label-md text-on-surface tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase quantity of ${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={buttonClass}
      >
        <Icon name="add" size={16} />
      </button>
    </div>
  )
}
