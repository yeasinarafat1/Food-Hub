import { formatMoney } from '../../lib/format.js'
import { QuantityStepper } from './QuantityStepper.jsx'

/** One line in the storefront bag, with size/extras and line total. */
export function CartItem({ item, onQtyChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-title-sm text-on-surface">{item.name}</p>
        {item.options.length > 0 ? (
          <p className="text-body-sm text-on-surface-variant">{item.options.join(' · ')}</p>
        ) : null}
        <p className="text-body-sm text-on-surface-variant tabular-nums">
          {formatMoney(item.unitPrice)} each
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <QuantityStepper
          value={item.qty}
          onChange={(qty) => onQtyChange(item.key, qty)}
          label={item.name}
          min={0}
        />
        <span className="w-16 text-right text-title-sm text-on-surface tabular-nums">
          {formatMoney(item.unitPrice * item.qty)}
        </span>
      </div>
    </div>
  )
}
