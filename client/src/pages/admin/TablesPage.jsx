import { useEffect, useState } from 'react'
import { AvailabilityNotice } from '../../components/ui/AvailabilityNotice.jsx'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader, SearchField } from '../../components/ui/PageHeader.jsx'
import { EmptyState } from '../../components/ui/StatCard.jsx'
import { TableStatusCard } from '../../components/ui/TableStatusCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useReservationAvailability } from '../../hooks/useReservationAvailability.js'
import { useToast } from '../../hooks/useToast.js'
import { cn } from '../../lib/cn.js'
import {
  RESERVATION_GUEST_OPTIONS,
  RESERVATION_STATUS_FILTERS,
  RESERVATION_STATUS_META,
  TIME_SLOTS,
  buildStartsAt,
  formatReservationDate,
  formatReservationTime,
  toDateInputValue,
} from '../../lib/reservation.js'
import { reservationService } from '../../services/reservation.js'
import { tableService } from '../../services/table.js'

const STATUS_FLOW = {
  available: 'occupied',
  occupied: 'reserved',
  reserved: 'available',
}

const TABLE_STATUS_LABELS = {
  available: 'Available',
  occupied: 'Occupied',
  reserved: 'Reserved',
}

const LEGEND = [
  { label: 'Available', dot: 'bg-secondary' },
  { label: 'Occupied', dot: 'bg-error' },
  { label: 'Reserved', dot: 'bg-warning' },
]

const RESERVATION_PAGE_SIZE = 6

function errorMessage(error) {
  if (error?.errors?.length) {
    return error.errors.map((issue) => issue.message).join(' ')
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}

function tomorrowInputValue() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return toDateInputValue(tomorrow)
}

function emptyReservationForm() {
  return {
    name: '',
    phone: '',
    date: tomorrowInputValue(),
    time: '19:00',
    guests: '2',
    notes: '',
  }
}

export function TablesPage() {
  const { accessToken, user } = useAuth()
  const { message, show, dismiss } = useToast()
  const canManageTables = ['manager', 'admin'].includes(user?.role)

  const [tables, setTables] = useState([])
  const [tablesLoading, setTablesLoading] = useState(true)
  const [tablesError, setTablesError] = useState(null)
  const [tablesKey, setTablesKey] = useState(0)
  const [tableBusyId, setTableBusyId] = useState(null)

  const [reservations, setReservations] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [reservationsLoading, setReservationsLoading] = useState(true)
  const [reservationsError, setReservationsError] = useState(null)
  const [reservationsKey, setReservationsKey] = useState(0)
  const [statusFilter, setStatusFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [actionBusyId, setActionBusyId] = useState(null)
  const [pendingAction, setPendingAction] = useState(null)

  const [tableFormOpen, setTableFormOpen] = useState(false)
  const [tableFormKey, setTableFormKey] = useState(0)
  const [tableFormError, setTableFormError] = useState(null)
  const [tableSubmitting, setTableSubmitting] = useState(false)

  const [newReservationOpen, setNewReservationOpen] = useState(false)
  const [newReservationForm, setNewReservationForm] = useState(emptyReservationForm)
  const [newReservationError, setNewReservationError] = useState(null)
  const [newReservationSubmitting, setNewReservationSubmitting] = useState(false)
  const [newReservationReloadKey, setNewReservationReloadKey] = useState(0)

  const newAvailability = useReservationAvailability({
    date: newReservationOpen ? newReservationForm.date : '',
    time: newReservationOpen ? newReservationForm.time : '',
    guests: newReservationForm.guests,
    reloadKey: newReservationReloadKey,
  })

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    tableService
      .listTables({ limit: 100 }, accessToken)
      .then((data) => {
        if (!cancelled) setTables(data.tables)
      })
      .catch((error) => {
        if (!cancelled) setTablesError(errorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setTablesLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, tablesKey])

  useEffect(() => {
    const next = searchInput.trim()
    if (next === searchQuery) return undefined

    const timer = setTimeout(() => {
      setReservationsLoading(true)
      setReservationsError(null)
      setSearchQuery(next)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, searchQuery])

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false

    reservationService
      .listReservations(
        {
          page,
          limit: RESERVATION_PAGE_SIZE,
          status: statusFilter || undefined,
          search: searchQuery || undefined,
        },
        accessToken,
      )
      .then((data) => {
        if (cancelled) return
        setReservations(data.reservations)
        setPagination(data.pagination)
      })
      .catch((error) => {
        if (!cancelled) setReservationsError(errorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setReservationsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [accessToken, page, statusFilter, searchQuery, reservationsKey])

  function reloadTables() {
    setTablesLoading(true)
    setTablesError(null)
    setTablesKey((key) => key + 1)
  }

  function reloadReservations() {
    setReservationsLoading(true)
    setReservationsError(null)
    setReservationsKey((key) => key + 1)
  }

  function changeStatusFilter(value) {
    if (statusFilter === value && page === 1) return
    setReservationsLoading(true)
    setReservationsError(null)
    setStatusFilter(value)
    setPage(1)
  }

  function changePage(nextPage) {
    setReservationsLoading(true)
    setReservationsError(null)
    setPage(nextPage)
  }

  function openTableForm() {
    setTableFormError(null)
    setTableFormKey((key) => key + 1)
    setTableFormOpen(true)
  }

  async function submitTable(event) {
    event.preventDefault()
    if (tableSubmitting) return

    const data = new FormData(event.currentTarget)
    const number = String(data.get('number') ?? '').trim()
    const seats = Number(data.get('seats')) || 0
    if (!number) return

    setTableSubmitting(true)
    setTableFormError(null)

    try {
      const { table } = await tableService.createTable({ number, seats }, accessToken)
      show(`Table ${table.number} added to the floor plan`)
      setTableFormOpen(false)
      setTablesKey((key) => key + 1)
    } catch (error) {
      setTableFormError(errorMessage(error))
    } finally {
      setTableSubmitting(false)
    }
  }

  async function cycleTableStatus(table) {
    if (tableBusyId) return
    const nextStatus = STATUS_FLOW[table.status] ?? 'available'

    setTableBusyId(table.id)
    try {
      const { table: updated } = await tableService.updateTableStatus(
        table.id,
        nextStatus,
        accessToken,
      )
      setTables((current) =>
        current.map((entry) => (entry.id === updated.id ? updated : entry)),
      )
    } catch (error) {
      show(errorMessage(error))
    } finally {
      setTableBusyId(null)
    }
  }

  function openNewReservation() {
    setNewReservationForm(emptyReservationForm())
    setNewReservationError(null)
    setNewReservationReloadKey((key) => key + 1)
    setNewReservationOpen(true)
  }

  function updateNewReservation(field, value) {
    setNewReservationError(null)
    setNewReservationForm((current) => ({ ...current, [field]: value }))
  }

  async function submitNewReservation(event) {
    event.preventDefault()
    if (newAvailability.status !== 'available' || newReservationSubmitting) return

    const startsAt = buildStartsAt(newReservationForm.date, newReservationForm.time)
    if (!startsAt) return

    setNewReservationSubmitting(true)
    setNewReservationError(null)

    try {
      const { reservation } = await reservationService.createReservation(
        {
          customerName: newReservationForm.name.trim(),
          phone: newReservationForm.phone.trim(),
          guests: Number(newReservationForm.guests),
          startsAt: startsAt.toISOString(),
          notes: newReservationForm.notes.trim(),
        },
        accessToken,
      )
      show(
        `Reservation confirmed for ${reservation.customerName} at Table ${reservation.table?.number}`,
      )
      setNewReservationOpen(false)
      setPage(1)
      setReservationsKey((key) => key + 1)
      setTablesKey((key) => key + 1)
    } catch (error) {
      setNewReservationError(errorMessage(error))
      setNewReservationReloadKey((key) => key + 1)
    } finally {
      setNewReservationSubmitting(false)
    }
  }

  async function performStatusUpdate(reservation, status) {
    if (actionBusyId) return

    setActionBusyId(reservation.id)
    try {
      await reservationService.updateReservationStatus(reservation.id, status, accessToken)
      show(`${reservation.customerName} marked ${RESERVATION_STATUS_META[status]?.label ?? status}`)
      setPendingAction(null)
      setReservationsKey((key) => key + 1)
    } catch (error) {
      show(errorMessage(error))
      setPendingAction(null)
    } finally {
      setActionBusyId(null)
    }
  }

  function handleReservationAction(reservation, status) {
    if (status === 'cancelled' || status === 'no-show') {
      setPendingAction({ reservation, status })
      return
    }
    performStatusUpdate(reservation, status)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Tables & Reservations' }]}
        title="Tables & Reservations"
        description="Monitor live dining room floor status and manage guest table bookings."
        actions={
          <>
            <Button variant="outline" icon="event" onClick={openNewReservation}>
              New Reservation
            </Button>
            {canManageTables ? (
              <Button icon="add" onClick={openTableForm}>
                Add Table
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-col gap-5">
        <Card className="flex flex-col gap-5 p-5 sm:p-6">
          <CardHeader
            title="Dining Floor Plan"
            description="Click any table to cycle its live status."
            action={
              <ul aria-label="Table status legend" className="flex flex-wrap items-center gap-4">
                {LEGEND.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center gap-1.5 font-label text-label-md text-on-surface"
                  >
                    <span aria-hidden="true" className={`size-2.5 rounded-full ${item.dot}`} />
                    {item.label}
                  </li>
                ))}
              </ul>
            }
          />

          {tablesLoading ? (
            <p
              role="status"
              className="rounded-md border border-outline bg-surface p-6 text-center text-body-md text-on-surface-variant"
            >
              Loading floor plan…
            </p>
          ) : tablesError ? (
            <EmptyState
              icon="cloud_off"
              title="Could not load tables"
              description={tablesError}
              action={
                <Button variant="outline" size="sm" onClick={reloadTables}>
                  Try again
                </Button>
              }
            />
          ) : tables.length === 0 ? (
            <EmptyState
              icon="table_restaurant"
              title="No tables yet"
              description="Add tables so guests can reserve them."
              action={
                canManageTables ? (
                  <Button size="sm" icon="add" onClick={openTableForm}>
                    Add Table
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 rounded-md border border-outline bg-surface p-4 sm:grid-cols-4 lg:grid-cols-8">
              {tables.map((table) => (
                <TableStatusCard
                  key={table.id}
                  number={table.number}
                  seats={table.seats}
                  status={TABLE_STATUS_LABELS[table.status] ?? table.status}
                  onCycle={() => cycleTableStatus(table)}
                />
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <CardHeader
            title="Reservations"
            description="Search, filter and update guest table bookings."
            action={
              <Badge tone="neutral">
                {pagination.total} {pagination.total === 1 ? 'booking' : 'bookings'}
              </Badge>
            }
          />

          <div className="flex flex-col gap-3">
            <SearchField
              id="reservations-search"
              label="Search reservations"
              placeholder="Search by guest name or phone…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="max-w-md"
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by reservation status">
              {RESERVATION_STATUS_FILTERS.map((filter) => {
                const active = statusFilter === filter.value
                return (
                  <button
                    key={filter.value || 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeStatusFilter(filter.value)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 font-label text-label-md transition-colors motion-state',
                      'focus-visible:ring-2 focus-visible:ring-primary',
                      active
                        ? 'border-primary bg-primary-container text-on-primary-container'
                        : 'border-outline bg-surface text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                    )}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>
          </div>

          {reservationsLoading ? (
            <p
              role="status"
              className="rounded-md border border-outline bg-surface p-6 text-center text-body-md text-on-surface-variant"
            >
              Loading reservations…
            </p>
          ) : reservationsError ? (
            <EmptyState
              icon="cloud_off"
              title="Could not load reservations"
              description={reservationsError}
              action={
                <Button variant="outline" size="sm" onClick={reloadReservations}>
                  Try again
                </Button>
              }
            />
          ) : reservations.length === 0 ? (
            <EmptyState
              icon="event_busy"
              title="No reservations found"
              description={
                statusFilter || searchQuery
                  ? 'Try another status or search term.'
                  : 'New bookings will appear here.'
              }
              action={
                statusFilter || searchQuery ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReservationsLoading(true)
                      setReservationsError(null)
                      setStatusFilter('')
                      setSearchInput('')
                      setSearchQuery('')
                      setPage(1)
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {reservations.map((reservation) => {
                const meta =
                  RESERVATION_STATUS_META[reservation.status] ?? {
                    label: reservation.status,
                    tone: 'neutral',
                  }
                const busy = actionBusyId === reservation.id

                return (
                  <li
                    key={reservation.id}
                    className="flex flex-col gap-4 rounded-md border border-outline bg-surface p-4 xl:flex-row xl:items-start xl:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
                        <Icon name="calendar_today" size={20} />
                      </span>
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-title-md text-on-surface">
                            {reservation.customerName}
                          </span>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <span className="text-body-sm text-on-surface-variant tabular-nums">
                            {reservation.guests}{' '}
                            {reservation.guests === 1 ? 'guest' : 'guests'}
                          </span>
                        </div>
                        <p className="text-body-sm text-on-surface-variant tabular-nums">
                          {formatReservationDate(reservation.startsAt)} ·{' '}
                          {formatReservationTime(reservation.startsAt)} · Table{' '}
                          {reservation.table?.number ?? '—'}
                          {reservation.table ? ` (${reservation.table.seats} seats)` : ''} ·{' '}
                          {reservation.phone}
                        </p>
                        {reservation.notes ? (
                          <p className="text-body-sm text-on-surface-variant italic">
                            “{reservation.notes}”
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                      {reservation.status === 'confirmed' ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleReservationAction(reservation, 'seated')}
                          >
                            Seat
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleReservationAction(reservation, 'cancelled')}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleReservationAction(reservation, 'no-show')}
                          >
                            No-show
                          </Button>
                        </>
                      ) : null}
                      {reservation.status === 'seated' ? (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => handleReservationAction(reservation, 'completed')}
                        >
                          Complete
                        </Button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {!reservationsLoading && !reservationsError && pagination.total > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline pt-4">
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total}{' '}
                {pagination.total === 1 ? 'reservation' : 'reservations'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || reservationsLoading}
                  onClick={() => changePage(Math.max(1, page - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages || reservationsLoading}
                  onClick={() => changePage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      </div>

      <Modal
        open={tableFormOpen}
        onClose={() => setTableFormOpen(false)}
        title="Add Table"
        description="New tables are available for online reservations right away."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTableFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="table-form" disabled={tableSubmitting}>
              {tableSubmitting ? 'Saving…' : 'Add Table'}
            </Button>
          </>
        }
      >
        <form id="table-form" key={tableFormKey} onSubmit={submitTable} className="flex flex-col gap-4">
          {tableFormError ? (
            <p
              role="alert"
              className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            >
              {tableFormError}
            </p>
          ) : null}
          <Field id="table-number" label="Table number" required>
            {(props) => (
              <Input {...props} name="number" placeholder="e.g. T-09" maxLength={10} required />
            )}
          </Field>
          <Field id="table-seats" label="Seating capacity" required>
            {(props) => (
              <Input
                {...props}
                name="seats"
                type="number"
                min="1"
                max="50"
                defaultValue={4}
                required
              />
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={newReservationOpen}
        onClose={() => setNewReservationOpen(false)}
        title="New Reservation"
        description="Check a date and time; the smallest free table is assigned automatically."
        footer={
          <>
            <Button variant="ghost" onClick={() => setNewReservationOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-reservation-form"
              disabled={newAvailability.status !== 'available' || newReservationSubmitting}
              aria-busy={newReservationSubmitting}
            >
              {newReservationSubmitting ? 'Confirming…' : 'Confirm Reservation'}
            </Button>
          </>
        }
      >
        <form
          id="admin-reservation-form"
          onSubmit={submitNewReservation}
          className="flex flex-col gap-4"
        >
          {newReservationError ? (
            <p
              role="alert"
              className="rounded-base border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            >
              {newReservationError}
            </p>
          ) : null}

          <Field id="admin-reservation-name" label="Customer name" required>
            {(props) => (
              <Input
                {...props}
                name="name"
                value={newReservationForm.name}
                onChange={(event) => updateNewReservation('name', event.target.value)}
                placeholder="Full name"
                maxLength={80}
                required
              />
            )}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="admin-reservation-phone" label="Contact number" required>
              {(props) => (
                <Input
                  {...props}
                  name="phone"
                  type="tel"
                  value={newReservationForm.phone}
                  onChange={(event) => updateNewReservation('phone', event.target.value)}
                  placeholder="+1 (555) 000-0000"
                  required
                />
              )}
            </Field>
            <Field id="admin-reservation-guests" label="Guests" required>
              {(props) => (
                <Select
                  {...props}
                  name="guests"
                  value={newReservationForm.guests}
                  onChange={(event) => updateNewReservation('guests', event.target.value)}
                >
                  {RESERVATION_GUEST_OPTIONS.map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="admin-reservation-date" label="Date" required>
              {(props) => (
                <Input
                  {...props}
                  name="date"
                  type="date"
                  min={toDateInputValue()}
                  value={newReservationForm.date}
                  onChange={(event) => updateNewReservation('date', event.target.value)}
                  required
                />
              )}
            </Field>
            <Field id="admin-reservation-time" label="Time" required>
              {(props) => (
                <Select
                  {...props}
                  name="time"
                  value={newReservationForm.time}
                  onChange={(event) => updateNewReservation('time', event.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <Field id="admin-reservation-notes" label="Special requests (optional)">
            {(props) => (
              <Input
                {...props}
                name="notes"
                value={newReservationForm.notes}
                onChange={(event) => updateNewReservation('notes', event.target.value)}
                placeholder="Window booth, high chair, allergies…"
                maxLength={300}
              />
            )}
          </Field>

          <AvailabilityNotice availability={newAvailability} time={newReservationForm.time} />
        </form>
      </Modal>

      <Modal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title={pendingAction?.status === 'cancelled' ? 'Cancel reservation?' : 'Mark as no-show?'}
        description={
          pendingAction?.status === 'cancelled'
            ? `Cancel the reservation for ${pendingAction?.reservation.customerName}? The slot will be freed for other guests.`
            : `Mark ${pendingAction?.reservation.customerName} as a no-show? This is only allowed 15 minutes after the start time.`
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingAction(null)}>
              Keep reservation
            </Button>
            <Button
              variant="danger"
              disabled={Boolean(actionBusyId)}
              onClick={() =>
                pendingAction && performStatusUpdate(pendingAction.reservation, pendingAction.status)
              }
            >
              {pendingAction?.status === 'cancelled' ? 'Cancel Reservation' : 'Mark No-show'}
            </Button>
          </>
        }
      />

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
