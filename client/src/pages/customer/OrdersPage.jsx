import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AvailabilityNotice } from '../../components/ui/AvailabilityNotice.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useReservationAvailability } from '../../hooks/useReservationAvailability.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import { formatMoney } from '../../lib/format.js'
import {
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatOrderDateTime,
} from '../../lib/order.js'
import {
  RESERVATION_GUEST_OPTIONS,
  RESERVATION_STATUS_META,
  TIME_SLOTS,
  buildStartsAt,
  formatReservationDateTime,
  toDateInputValue,
} from '../../lib/reservation.js'
import { orderService } from '../../services/order.js'
import { reservationService } from '../../services/reservation.js'

const STEP_STYLES = {
  done: 'bg-secondary text-on-secondary',
  current: 'bg-primary text-on-primary',
  pending: 'bg-surface-container text-on-surface-variant',
}

const ORDER_FLOW = [
  { key: 'pending', label: 'Order Placed', icon: 'receipt_long' },
  { key: 'confirmed', label: 'Confirmed', icon: 'task_alt' },
  { key: 'preparing', label: 'Preparing', icon: 'restaurant' },
  { key: 'ready', label: 'Ready', icon: 'takeout_dining' },
  { key: 'completed', label: 'Completed', icon: 'check_circle' },
]

function CustomerOrderCard({ order }) {
  const statusMeta = ORDER_STATUS_META[order.status] ?? {
    label: order.status,
    tone: 'neutral',
  }
  const paymentMeta = PAYMENT_STATUS_META[order.payment.status] ?? {
    label: order.payment.status,
    tone: 'neutral',
  }
  const currentIndex = ORDER_FLOW.findIndex((step) => step.key === order.status)

  return (
    <Card className="flex flex-col gap-5 p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline pb-4">
        <div>
          <p className="font-mono text-mono-md text-primary tabular-nums">
            {order.orderNumber} · {ORDER_TYPE_LABELS[order.type] ?? order.type}
            {order.type === 'dine-in' && order.table ? ` (Table ${order.table.number})` : ''}
          </p>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {formatOrderDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={paymentMeta.tone}>
            {PAYMENT_METHOD_LABELS[order.payment.method] ?? order.payment.method} ·{' '}
            {paymentMeta.label}
          </Badge>
          <Badge tone={statusMeta.tone} dot>
            {statusMeta.label}
          </Badge>
        </div>
      </div>

      {order.status === 'cancelled' ? (
        <p className="rounded-base bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          This order was cancelled.
          {order.payment.status === 'refunded'
            ? ` Payment refunded (${order.payment.refundId || 'fake refund'}).`
            : ''}
        </p>
      ) : (
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {ORDER_FLOW.map((step, index) => {
            const done = index < currentIndex || order.status === 'completed'
            const current = index === currentIndex && order.status !== 'completed'
            const state = done ? 'done' : current ? 'current' : 'pending'
            const label =
              step.key === 'ready' && order.type === 'delivery' ? 'Out for Delivery' : step.label

            return (
              <li key={step.key} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full',
                    STEP_STYLES[state],
                  )}
                >
                  <Icon name={done ? 'check' : step.icon} size={18} />
                </span>
                <p
                  className={cn(
                    'text-title-sm',
                    state === 'pending' ? 'text-on-surface-variant' : 'text-on-surface',
                  )}
                >
                  {label}
                </p>
              </li>
            )
          })}
        </ol>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <ul className="flex min-w-0 flex-1 flex-col divide-y divide-outline rounded-base border border-outline bg-surface px-3">
          {order.items.map((item, index) => (
            <li
              key={`${item.menuItem ?? item.name}-${index}`}
              className="flex items-start justify-between gap-3 py-2.5 text-body-sm"
            >
              <span>
                <span className="text-on-surface">
                  {item.quantity}x {item.name}
                </span>
                {item.options?.length ? (
                  <span className="block text-on-surface-variant">{item.options.join(' · ')}</span>
                ) : null}
              </span>
              <span className="text-on-surface tabular-nums">{formatMoney(item.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <div className="flex w-full flex-col gap-1.5 rounded-base border border-outline bg-surface p-4 text-body-sm sm:w-64">
          <div className="flex justify-between text-on-surface-variant">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatMoney(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant">
            <span>Tax</span>
            <span className="tabular-nums">{formatMoney(order.taxAmount)}</span>
          </div>
          <div className="flex justify-between text-on-surface-variant">
            <span>Service charge</span>
            <span className="tabular-nums">{formatMoney(order.serviceCharge)}</span>
          </div>
          {order.deliveryFee > 0 ? (
            <div className="flex justify-between text-on-surface-variant">
              <span>Delivery fee</span>
              <span className="tabular-nums">{formatMoney(order.deliveryFee)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-outline pt-2 text-title-md text-on-surface">
            <span>Total</span>
            <span className="text-primary tabular-nums">{formatMoney(order.total)}</span>
          </div>
        </div>
      </div>

      {order.type === 'delivery' && order.deliveryAddress ? (
        <p className="text-body-sm text-on-surface-variant">
          Deliver to: {order.deliveryAddress.street}, {order.deliveryAddress.city}
          {order.deliveryAddress.area ? `, ${order.deliveryAddress.area}` : ''}
        </p>
      ) : null}
    </Card>
  )
}

function tomorrowInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return toDateInputValue(tomorrow)
}

export function OrdersPage() {
  const { user, accessToken } = useAuth()
  const { message, show, dismiss } = useToast()
  const [ordersKey, setOrdersKey] = useState(0)
  const [ordersState, setOrdersState] = useState({ key: null, orders: [], error: null })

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

  const ordersRequestKey = `${accessToken ?? ''}|${ordersKey}`

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    orderService
      .listMyOrders(accessToken)
      .then((orders) => {
        if (!cancelled) setOrdersState({ key: ordersRequestKey, orders, error: null })
      })
      .catch((error) => {
        if (!cancelled) {
          setOrdersState({
            key: ordersRequestKey,
            orders: [],
            error: error?.message ?? 'Could not load your orders.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, ordersRequestKey])

  const ordersLoading = Boolean(accessToken) && ordersState.key !== ordersRequestKey
  const orders = ordersState.key === ordersRequestKey ? ordersState.orders : []
  const ordersError = ordersState.key === ordersRequestKey ? ordersState.error : null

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
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-label text-label-md tracking-widest text-primary uppercase">
              Live Kitchen Updates
            </p>
            <h1 className="mt-1 text-headline-lg text-on-surface">My Orders</h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon="refresh"
            onClick={() => setOrdersKey((key) => key + 1)}
          >
            Refresh
          </Button>
        </div>

        {ordersLoading ? (
          <p
            role="status"
            className="rounded-md border border-outline bg-surface-container-lowest p-8 text-center text-body-md text-on-surface-variant shadow-card"
          >
            Loading your orders…
          </p>
        ) : ordersError ? (
          <Card className="flex flex-col items-start gap-3 p-6">
            <p role="alert" className="text-body-md text-on-error-container">
              {ordersError}
            </p>
            <Button variant="outline" size="sm" onClick={() => setOrdersKey((key) => key + 1)}>
              Try again
            </Button>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 p-8 text-center">
            <Icon name="receipt_long" size={44} className="text-primary/30" />
            <h2 className="text-title-lg text-on-surface">No orders yet</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Browse the menu and place an order — it will show up here with live status updates.
            </p>
            <Link to="/menu">
              <Button>Browse Menu</Button>
            </Link>
          </Card>
        ) : (
          orders.map((order) => <CustomerOrderCard key={order.id} order={order} />)
        )}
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
