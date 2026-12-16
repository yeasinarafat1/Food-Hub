import { useEffect, useState } from 'react'
import { AvailabilityNotice } from '../../components/ui/AvailabilityNotice.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useReservationAvailability } from '../../hooks/useReservationAvailability.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import {
  RESERVATION_GUEST_OPTIONS,
  RESERVATION_STATUS_META,
  TIME_SLOTS,
  buildStartsAt,
  formatReservationDateTime,
  toDateInputValue,
} from '../../lib/reservation.js'
import { ACTIVE_ORDER, PAST_ORDERS } from '../../data/reservations.js'
import { MENU_DISHES } from '../../data/menu.js'
import { reservationService } from '../../services/reservation.js'

const STEP_STYLES = {
  done: 'bg-secondary text-on-secondary',
  current: 'bg-primary text-on-primary',
  pending: 'bg-surface-container text-on-surface-variant',
}

function tomorrowInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return toDateInputValue(tomorrow)
}

export function OrdersPage() {
  const { add } = useCart()
  const { user, accessToken } = useAuth()
  const { message, show, dismiss } = useToast()

  const [form, setForm] = useState(() => ({
    name: null,
    phone: null,
    date: tomorrowInputValue(),
    time: '19:00',
    guests: '2',
    notes: '',
  }))
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState(null)
  const [confirmedReservation, setConfirmedReservation] = useState(null)
  const [myReservations, setMyReservations] = useState([])
  const [reloadKey, setReloadKey] = useState(0)
  const [mineKey, setMineKey] = useState(0)
  const availability = useReservationAvailability({
    date: form.date,
    time: form.time,
    guests: form.guests,
    reloadKey,
  })

  const defaultName = user ? `${user.first_name} ${user.last_name}`.trim() : ''
  const defaultPhone = user?.phone_number ?? ''
  const nameValue = form.name ?? defaultName
  const phoneValue = form.phone ?? defaultPhone
  const visibleReservations = accessToken ? myReservations : []

  useEffect(() => {
    if (!accessToken) return undefined

    let cancelled = false
    reservationService
      .listMyReservations(accessToken)
      .then((list) => {
        if (!cancelled) setMyReservations(list)
      })
      .catch(() => {
        if (!cancelled) setMyReservations([])
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, mineKey])

  function updateField(field, value) {
    setBookingError(null)
    setForm((current) => ({ ...current, [field]: value }))
  }

  function reorder(order) {
    order.items.forEach((item) => {
      const dish = MENU_DISHES.find((entry) => entry.id === item.id)
      if (dish) add(dish, { qty: item.qty })
    })
    show(`Items from ${order.id} added to your bag`)
  }

  async function confirmReservation(event) {
    event.preventDefault()
    if (availability.status !== 'available' || submitting) return

    const startsAt = buildStartsAt(form.date, form.time)
    if (!startsAt) return

    setSubmitting(true)
    setBookingError(null)

    try {
      const { reservation } = await reservationService.createReservation(
        {
          customerName: nameValue.trim(),
          phone: phoneValue.trim(),
          guests: Number(form.guests),
          startsAt: startsAt.toISOString(),
          notes: form.notes.trim(),
        },
        accessToken,
      )
      setConfirmedReservation(reservation)
      setForm((current) => ({ ...current, notes: '' }))
      setReloadKey((key) => key + 1)
      setMineKey((key) => key + 1)
      show(`Table ${reservation.table?.number} reserved for ${formatReservationDateTime(reservation.startsAt)}`)
    } catch (error) {
      const detail = error?.errors?.length
        ? error.errors.map((issue) => issue.message).join(' ')
        : error?.message
      setBookingError(detail ?? 'Could not confirm the reservation. Please try again.')
      setReloadKey((key) => key + 1)
    } finally {
      setSubmitting(false)
    }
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
              Join us in our main dining room or reserve a quiet window booth. Pick a date and time
              to see instantly which table is free, confirmed on the spot.
            </p>
            {accessToken ? (
              <div className="flex flex-col gap-3 rounded-md border border-outline bg-surface-container-lowest p-5">
                <h3 className="text-title-md text-on-surface">My Reservations</h3>
                {visibleReservations.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">
                    No reservations yet. Book a table and it will appear here.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {visibleReservations.map((reservation) => {
                      const meta = RESERVATION_STATUS_META[reservation.status]
                      return (
                        <li
                          key={reservation.id}
                          className="flex flex-wrap items-start justify-between gap-3 rounded-base border border-outline bg-surface p-3.5"
                        >
                          <span className="flex flex-col gap-0.5">
                            <span className="font-label text-label-lg text-on-surface tabular-nums">
                              {formatReservationDateTime(reservation.startsAt)}
                            </span>
                            <span className="text-body-sm text-on-surface-variant">
                              {reservation.table ? `Table ${reservation.table.number}` : 'Table pending'} ·{' '}
                              {reservation.guests} {reservation.guests === 1 ? 'guest' : 'guests'}
                            </span>
                          </span>
                          <Badge tone={meta?.tone ?? 'neutral'}>{meta?.label ?? reservation.status}</Badge>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="flex min-h-[200px] items-center justify-center rounded-md border border-outline bg-surface-container-lowest p-6">
                <Icon name="event_seat" size={96} className="text-primary/20" />
              </div>
            )}
          </div>

          <div className="rounded-md border border-outline bg-surface-container-lowest p-6 sm:p-8 lg:col-span-7">
            <form onSubmit={confirmReservation} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="reservation-name" label="Full Name" required>
                {(props) => (
                  <Input
                    {...props}
                    name="name"
                    value={nameValue}
                    onChange={(event) => updateField('name', event.target.value)}
                    placeholder="Elena Rostova"
                    autoComplete="name"
                    required
                  />
                )}
              </Field>

              <Field id="reservation-phone" label="Phone Number" required>
                {(props) => (
                  <Input
                    {...props}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phoneValue}
                    onChange={(event) => updateField('phone', event.target.value)}
                    placeholder="+1 (555) 234-8910"
                    required
                  />
                )}
              </Field>

              <Field id="reservation-date" label="Date" required>
                {(props) => (
                  <Input
                    {...props}
                    name="date"
                    type="date"
                    min={toDateInputValue()}
                    value={form.date}
                    onChange={(event) => updateField('date', event.target.value)}
                    required
                  />
                )}
              </Field>

              <Field id="reservation-time" label="Time" required>
                {(props) => (
                  <Select
                    {...props}
                    name="time"
                    value={form.time}
                    onChange={(event) => updateField('time', event.target.value)}
                    required
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              <Field id="reservation-guests" label="Number of Guests" required>
                {(props) => (
                  <Select
                    {...props}
                    name="guests"
                    value={form.guests}
                    onChange={(event) => updateField('guests', event.target.value)}
                  >
                    {RESERVATION_GUEST_OPTIONS.map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? 'Guest' : 'Guests'}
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
                    value={form.notes}
                    onChange={(event) => updateField('notes', event.target.value)}
                    maxLength={300}
                    placeholder="Window booth, anniversary, dietary allergies…"
                  />
                )}
              </Field>

              <AvailabilityNotice
                availability={availability}
                time={form.time}
                className="sm:col-span-2"
              />

              {bookingError ? (
                <p
                  role="alert"
                  className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container sm:col-span-2"
                >
                  {bookingError}
                </p>
              ) : null}

              {confirmedReservation ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-md bg-success-container p-4 text-on-success-container sm:col-span-2"
                >
                  <Icon name="check_circle" size={20} className="mt-0.5 shrink-0" />
                  <div className="flex flex-col gap-1">
                    <p className="font-label text-label-lg">
                      Reservation confirmed — Table {confirmedReservation.table?.number} for{' '}
                      {confirmedReservation.guests}{' '}
                      {confirmedReservation.guests === 1 ? 'guest' : 'guests'}.
                    </p>
                    <p className="text-body-sm tabular-nums">
                      {formatReservationDateTime(confirmedReservation.startsAt)} · Ref{' '}
                      {confirmedReservation.id.slice(-6).toUpperCase()}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 sm:col-span-2">
                <p className="mr-auto text-body-sm text-on-surface-variant">
                  {accessToken
                    ? 'Your reservation will be saved to My Reservations.'
                    : 'Booking as a guest — sign in to track reservations.'}
                </p>
                <Button
                  type="submit"
                  disabled={availability.status !== 'available' || submitting}
                  aria-busy={submitting}
                >
                  {submitting ? 'Confirming…' : 'Confirm Table Reservation'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
