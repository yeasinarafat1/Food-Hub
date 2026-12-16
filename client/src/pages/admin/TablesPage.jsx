import { useState } from 'react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import { Field, Input, Select } from '../../components/ui/Form.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { TableStatusCard } from '../../components/ui/TableStatusCard.jsx'
import { Toast } from '../../components/ui/Toast.jsx'
import { useToast } from '../../hooks/useToast.js'
import {
  RESERVATIONS,
  RESERVATION_STATUS_TONES,
  TABLES,
  TABLE_STATUS_FLOW,
} from '../../data/tables.js'

const LEGEND = [
  { label: 'Available', dot: 'bg-secondary' },
  { label: 'Occupied', dot: 'bg-error' },
  { label: 'Reserved', dot: 'bg-warning' },
]

export function TablesPage() {
  const [tables, setTables] = useState(TABLES)
  const [reservations, setReservations] = useState(RESERVATIONS)
  const [tableFormOpen, setTableFormOpen] = useState(false)
  const [reservationFormOpen, setReservationFormOpen] = useState(false)
  const { message, show, dismiss } = useToast()

  function cycleStatus(index) {
    setTables((current) =>
      current.map((table, tableIndex) =>
        tableIndex === index ? { ...table, status: TABLE_STATUS_FLOW[table.status] } : table,
      ),
    )
  }

  function addTable(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const number = String(data.get('number') ?? '').trim()
    if (!number) return

    setTables((current) => [
      ...current,
      { number, seats: Number(data.get('seats')) || 4, status: 'Available' },
    ])
    show(`Table ${number} added to the demo floor plan`)
    setTableFormOpen(false)
  }

  function addReservation(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) return

    setReservations((current) => [
      {
        name,
        phone: String(data.get('phone') ?? ''),
        time: String(data.get('time') ?? ''),
        guests: Number(data.get('guests')) || 2,
        table: String(data.get('table') ?? ''),
        status: 'Confirmed',
      },
      ...current,
    ])
    show(`Reservation added for ${name}`)
    setReservationFormOpen(false)
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Restaurant Management' }, { label: 'Tables & Reservations' }]}
        title="Tables & Reservations"
        description="Monitor live dining room floor status and manage upcoming table bookings."
        actions={
          <>
            <Button variant="outline" icon="event" onClick={() => setReservationFormOpen(true)}>
              New Reservation
            </Button>
            <Button icon="add" onClick={() => setTableFormOpen(true)}>
              Add Table
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Card className="flex flex-col gap-5 p-5 lg:col-span-7 sm:p-6">
          <CardHeader
            title="Dining Floor Plan"
            description="Click any table to cycle its live status."
            action={
              <ul aria-label="Table status legend" className="flex flex-wrap items-center gap-4">
                {LEGEND.map((item) => (
                  <li key={item.label} className="flex items-center gap-1.5 font-label text-label-md text-on-surface">
                    <span aria-hidden="true" className={`size-2.5 rounded-full ${item.dot}`} />
                    {item.label}
                  </li>
                ))}
              </ul>
            }
          />

          <div className="grid grid-cols-2 gap-3 rounded-md border border-outline bg-surface p-4 sm:grid-cols-4">
            {tables.map((table, index) => (
              <TableStatusCard
                key={`${table.number}-${index}`}
                number={table.number}
                seats={table.seats}
                status={table.status}
                onCycle={() => cycleStatus(index)}
              />
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5 lg:col-span-5 sm:p-6">
          <CardHeader
            title="Upcoming Reservations"
            action={<span className="font-label text-label-md text-on-surface-variant">Today</span>}
          />

          <ul className="flex flex-col gap-3">
            {reservations.map((reservation) => (
              <li
                key={`${reservation.name}-${reservation.time}`}
                className="flex items-start justify-between gap-3 rounded-md border border-outline bg-surface p-4"
              >
                <span className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-base bg-primary-container text-on-primary-container">
                    <Icon name="calendar_today" size={20} />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-title-md text-on-surface">{reservation.name}</span>
                    <span className="text-body-sm text-on-surface-variant tabular-nums">
                      {reservation.time} · {reservation.table} · {reservation.guests} guests
                    </span>
                    <span className="text-body-sm text-on-surface-variant tabular-nums">
                      {reservation.phone}
                    </span>
                  </span>
                </span>
                <Badge tone={RESERVATION_STATUS_TONES[reservation.status]}>
                  {reservation.status}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal
        open={tableFormOpen}
        onClose={() => setTableFormOpen(false)}
        title="Add Table"
        description="Demo form — nothing is saved to the server."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTableFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="table-form">
              Add Table
            </Button>
          </>
        }
      >
        <form id="table-form" onSubmit={addTable} className="flex flex-col gap-4">
          <Field id="table-number" label="Table number" required>
            {(props) => <Input {...props} name="number" placeholder="e.g. T-09" required />}
          </Field>
          <Field id="table-seats" label="Seating capacity" required>
            {(props) => (
              <Input {...props} name="seats" type="number" min="1" max="16" defaultValue={4} required />
            )}
          </Field>
        </form>
      </Modal>

      <Modal
        open={reservationFormOpen}
        onClose={() => setReservationFormOpen(false)}
        title="New Reservation"
        description="Demo form — nothing is saved to the server."
        footer={
          <>
            <Button variant="ghost" onClick={() => setReservationFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="reservation-form">
              Confirm Reservation
            </Button>
          </>
        }
      >
        <form id="reservation-form" onSubmit={addReservation} className="flex flex-col gap-4">
          <Field id="reservation-name" label="Customer name" required>
            {(props) => <Input {...props} name="name" placeholder="Full name" required />}
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="reservation-phone" label="Contact number" required>
              {(props) => (
                <Input {...props} name="phone" type="tel" placeholder="+1 (555) 000-0000" required />
              )}
            </Field>
            <Field id="reservation-guests" label="Guests" required>
              {(props) => (
                <Input {...props} name="guests" type="number" min="1" max="12" defaultValue={4} required />
              )}
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="reservation-time" label="Date & time" required>
              {(props) => (
                <Input {...props} name="time" defaultValue="Today, 7:30 PM" required />
              )}
            </Field>
            <Field id="reservation-table" label="Assign table">
              {(props) => (
                <Select {...props} name="table" defaultValue={tables[0]?.number}>
                  {tables.map((table) => (
                    <option key={table.number} value={table.number}>
                      {table.number} ({table.seats} seats)
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </form>
      </Modal>

      <Toast message={message} onDismiss={dismiss} />
    </>
  )
}
