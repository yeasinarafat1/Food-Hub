# Tables & Reservations — Admin Section

Last updated: 2026-12-17

## Purpose

In the admin section, **Tables & Reservations** (`/admin/tables`) is the
restaurant's host desk. It has two jobs:

1. **Live floor monitoring** — shows every table and its current state
   (`Available`, `Occupied`, `Reserved`) so staff can see the dining room at a
   glance and update a table's state as guests sit, wait, or leave.
2. **Guest booking management** — staff can create a booking for a walk-in or
   phone guest and manage every existing booking through its lifecycle, with
   search, status filters and pagination.

It is the admin counterpart of the customer booking form on
`/my-orders#reservations`: customers book, and this page is where staff see
and manage those bookings.

## Who uses it

| Role | What they can do |
|---|---|
| `staff` | Monitor the floor (cycle table status), create reservations, update reservation statuses, search/filter bookings |
| `manager` | Everything staff can do, plus **Add Table** |
| `admin` | Everything manager can do |

Guests and customers cannot open `/admin/tables` (guest → sign in,
customer → Access denied).

## What each part does

### Dining Floor Plan

- Loads active tables from `GET /api/v1/tables`, sorted by table number.
- Each tile shows the table number, seat count and live status:
  **Available / Occupied / Reserved**.
- Clicking a tile cycles the status
  `Available → Occupied → Reserved → Available` through
  `PATCH /api/v1/tables/:id`.
- This status is the live floor/operations state only. Booking conflicts are
  calculated from reservation records, not from the tile status, so setting a
  table to `Occupied` or `Reserved` does **not** block online reservations.

### Add Table

- Visible to `manager` and `admin` only.
- Creates a table with a number and seating capacity through
  `POST /api/v1/tables`.
- Duplicate table numbers are rejected with an inline error.
- New tables are immediately available for reservations.
- Seeded layout (`npm run seed:tables`): T-01 (4), T-02 (2), T-03 (4),
  T-04 (6), T-05 (2), T-06 (4), T-07 (8), T-08 (4).

### New Reservation

- Staff/admin can book on behalf of a guest: customer name, phone, guests
  (1–12), date picker, 30-minute time slots (11:00–22:00), optional notes.
- Availability is checked live as the date/time/guests change. Submit stays
  disabled until a table is free.
- On submit the server re-checks atomically and auto-assigns the smallest
  fitting free active table. Booking lasts 60 minutes plus a 15-minute
  cleaning buffer.
- Staff/admin bookings are not attached to the staff member's account.

### Reservations list

- Lists all bookings (`GET /api/v1/reservations`) with guest name, phone,
  date/time, assigned table, guests, notes and status badge.
- Tools: search by guest name or phone, status filter chips, pagination.
- Status actions follow the server-enforced flow:
  - `confirmed` → **Seat** (`seated`), **Cancel** (`cancelled`), **No-show**
    (only allowed 15 minutes after the start time; confirm modal).
  - `seated` → **Complete** (`completed`).
  - `completed`, `cancelled`, `no-show` are terminal.
- Cancelling or marking no-show frees the slot for other guests.
- Seating/completing a reservation does not automatically change the
  floor-plan tile status; staff cycle the tile manually.

## How tables are used by reservations

1. A guest/admin picks date, time and party size.
2. The server reads `reservationDurationMinutes` (60) and
   `reservationBufferMinutes` (15) from `RestaurantSetting`.
3. It lists active tables with `seats >= guests`, sorted smallest first.
4. It picks the first table with no overlapping reservation (excluding
   `cancelled`, `no-show`, `completed`).
5. The assigned table number is returned and shown on the booking.
6. Concurrent bookings are protected by an atomic per-table booking lock.

## API endpoints used

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /api/v1/tables` | `staff`, `manager`, `admin` | Floor plan list |
| `POST /api/v1/tables` | `manager`, `admin` | Add table |
| `PATCH /api/v1/tables/:id` | `staff`, `manager`, `admin` | Cycle floor status |
| `GET /api/v1/reservations/availability` | Public | Check if a slot is free |
| `POST /api/v1/reservations` | Public (optional auth) | Create reservation |
| `GET /api/v1/reservations` | `staff`, `manager`, `admin` | Management list |
| `PATCH /api/v1/reservations/:id/status` | `staff`, `manager`, `admin` | Seat / complete / cancel / no-show |

## Not included yet

- Edit, deactivate or delete a table (`isActive` exists in the model but no UI).
- Edit or reschedule an existing reservation.
- Manual table selection (tables are always auto-assigned).
- Linking tables to dine-in orders (planned with the order/checkout task).
- Customer self-cancel of reservations.
- Automatic floor-status sync when a reservation is seated or completed.
