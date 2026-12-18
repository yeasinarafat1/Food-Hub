import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AvailabilityNotice } from '../../components/ui/AvailabilityNotice.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useReservationAvailability } from '../../hooks/useReservationAvailability.js'
import { useToast } from '../../hooks/useToast.js'
import {
  RESERVATION_GUEST_OPTIONS,
  RESERVATION_STATUS_META,
  TIME_SLOTS,
  buildStartsAt,
  formatReservationDateTime,
  toDateInputValue,
} from '../../lib/reservation.js'
import { reservationService } from '../../services/reservation.js'

function tomorrowInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return toDateInputValue(tomorrow)
}

export function ReservationsPage() {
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
          ...(accessToken ? { forSelf: true } : {}),
        },
        accessToken,
      )
      setConfirmedReservation(reservation)
      setForm((current) => ({ ...current, notes: '' }))
      setReloadKey((key) => key + 1)
      setMineKey((key) => key + 1)
      show(
        `Table ${reservation.table?.number} reserved for ${formatReservationDateTime(reservation.startsAt)}`,
      )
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
            Book Your Table
          </p>
          <h1 className="mt-1 text-headline-lg text-on-surface">Reserve a Dining Experience</h1>
          <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
            Join us in our main dining room or reserve a quiet window booth. Pick a date and time to
            see instantly which table is free, confirmed on the spot.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            {accessToken ? (
              <div className="flex flex-col gap-3 rounded-md border border-outline bg-surface-container-lowest p-5">
                <h2 className="text-title-md text-on-surface">My Reservations</h2>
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
                          <Badge tone={meta?.tone ?? 'neutral'}>
                            {meta?.label ?? reservation.status}
                          </Badge>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-md border border-outline bg-surface-container-lowest p-5">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                  <Icon name="event_seat" size={22} />
                </span>
                <h2 className="text-title-md text-on-surface">My Reservations</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Sign in to see your upcoming reservations here. You can still book a table as a
                  guest right now.
                </p>
                <Link to="/signin" state={{ from: '/reservations' }}>
                  <Button variant="outline" size="sm" icon="login">
                    Sign in
                  </Button>
                </Link>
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
