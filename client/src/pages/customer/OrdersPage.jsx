import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import { ACTIVE_ORDER, GUEST_OPTIONS, PAST_ORDERS } from '../../data/reservations.js'
import { MENU_DISHES } from '../../data/menu.js'

const STEP_STYLES = {
  done: 'bg-secondary text-on-secondary',
  current: 'bg-primary text-on-primary',
  pending: 'bg-surface-container text-on-surface-variant',
}

export function OrdersPage() {
  const { add } = useCart()
  const { message, show, dismiss } = useToast()
  const [confirmed, setConfirmed] = useState(false)

  function reorder(order) {
    order.items.forEach((item) => {
      const dish = MENU_DISHES.find((entry) => entry.id === item.id)
      if (dish) add(dish, { qty: item.qty })
    })
    show(`Items from ${order.id} added to your bag`)
  }

  function confirmReservation(event) {
    event.preventDefault()
    setConfirmed(true)
    show('Demo only — the reservation was not sent to the restaurant.')
  }

  return (
    <>
      <section className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6">
        <div>
          <p className="font-label text-label-md tracking-widest text-primary uppercase">
            Live Kitchen Updates
          </p>
          <h1 className="mt-1 text-headline-lg text-on-surface">My Orders</h1>
        </div>

        <Card className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
            <div>
              <p className="font-mono text-mono-md text-primary tabular-nums">
                {ACTIVE_ORDER.id} · {ACTIVE_ORDER.type} ({ACTIVE_ORDER.table})
              </p>
              <p className="mt-1 text-headline-sm text-on-surface">{ACTIVE_ORDER.summary}</p>
            </div>
            <Badge tone="info" dot>
              {ACTIVE_ORDER.status}
            </Badge>
          </div>

          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {ACTIVE_ORDER.steps.map((step) => (
              <li key={step.label} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                    STEP_STYLES[step.state],
                  )}
                >
                  <Icon name={step.state === 'done' ? 'check' : step.icon} size={18} />
                </span>
                <div>
                  <p
                    className={cn(
                      'text-title-sm',
                      step.state === 'pending' ? 'text-on-surface-variant' : 'text-on-surface',
                    )}
                  >
                    {step.label}
                  </p>
                  <p
                    className={cn(
                      'text-body-sm tabular-nums',
                      step.state === 'current' ? 'text-primary' : 'text-on-surface-variant',
                    )}
                  >
                    {step.meta}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <div className="overflow-hidden rounded-md border border-outline bg-surface-container-lowest">
          <div className="border-b border-outline bg-surface-container-low px-6 py-4">
            <h2 className="text-title-md text-on-surface">Past Order History</h2>
          </div>
          <ul className="divide-y divide-outline">
            {PAST_ORDERS.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <p className="font-mono text-mono-md text-on-surface tabular-nums">
                    {order.id} · {order.date}
                  </p>
                  <p className="text-body-md text-on-surface-variant">{order.summary}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-title-md text-on-surface tabular-nums">
                    {formatMoney(order.total)}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => reorder(order)}>
                    Reorder
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="reservations"
        className="scroll-mt-24 border-t border-outline bg-surface-container-low py-14"
      >
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Book Your Table
            </p>
            <h2 className="text-headline-lg text-on-surface">Reserve a Dining Experience</h2>
            <p className="text-body-md text-on-surface-variant">
              Join us in our main dining room or reserve a quiet window booth. Instant confirmation
              with flexible modifications.
            </p>
            <div className="flex min-h-[240px] items-center justify-center rounded-md border border-outline bg-surface-container-lowest p-6">
              <Icon name="event_seat" size={96} className="text-primary/20" />
            </div>
          </div>

          <div className="rounded-md border border-outline bg-surface-container-lowest p-6 sm:p-8 lg:col-span-7">
            <form onSubmit={confirmReservation} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="reservation-name" label="Full Name" required>
                {(props) => (
                  <Input {...props} name="name" placeholder="Elena Rostova" required />
                )}
              </Field>

              <Field id="reservation-phone" label="Phone Number" required>
                {(props) => (
                  <Input
                    {...props}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 (555) 234-8910"
                    required
                  />
                )}
              </Field>

              <Field id="reservation-time" label="Date & Time" required>
                {(props) => (
                  <Input {...props} name="time" defaultValue="Tomorrow, 7:30 PM" required />
                )}
              </Field>

              <Field id="reservation-guests" label="Number of Guests" required>
                {(props) => (
                  <Select {...props} name="guests" defaultValue={GUEST_OPTIONS[1]}>
                    {GUEST_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              <Field
                id="reservation-notes"
                label="Special Requests (Optional)"
                className="sm:col-span-2"
              >
                {(props) => (
                  <Input
                    {...props}
                    name="notes"
                    placeholder="Window booth, anniversary, dietary allergies…"
                  />
                )}
              </Field>

              <div className="flex justify-end pt-2 sm:col-span-2">
                <Button type="submit">Confirm Table Reservation</Button>
              </div>
            </form>

            {confirmed ? (
              <div
                role="status"
                className="mt-4 flex items-center gap-3 rounded-md bg-success-container p-4 text-on-success-container"
              >
                <Icon name="check_circle" size={20} />
                <p className="font-label text-label-lg">
                  Demo reservation captured — nothing was sent to the restaurant.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
