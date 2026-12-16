# Order Management Plan

Status: Agreed (ready for implementation)
Date: 2026-12-16

## 1. Two customer flows

### A. Home delivery (`type: 'delivery'`)

1. Customer picks dishes -> cart -> chooses Delivery.
2. Enters name, phone, delivery address, payment method.
3. Server recalculates subtotal, tax, delivery fee, total (poisha) - never trusts client prices.
4. Order created `pending`; kitchen/admin moves it through statuses.
5. No table or reservation is involved.

### B. Dining with table reservation (`type: 'dine-in'`)

1. Customer picks the date and start time they want, plus party size.
2. Server checks table availability for a 60-minute slot plus a 15-minute
   cleaning buffer (`startsAt` to `endsAt + 15 min`).
3. Server auto-assigns a table: the smallest free table with `seats >= guests`
   (customer does not pick the table). The reservation response returns the
   assigned table number.
4. Reservation is confirmed immediately (no admin approval step).
5. Customer can optionally pre-order food on the reservation, or order when seated.
6. The dine-in `Order` references the reservation/table; default is pay at the
   restaurant (payment `pending`, method `cash`), or prepay online.

### Order types (decided)

Only two order types: `delivery` and `dine-in`. There is no takeaway flow; the
current UI's Takeaway option/filter entries will be removed when the storefront
is wired to the API.

## 2. Model changes (vs `task/prompt7.md`)

### Reservation

- `customer` (User ref, optional for guests), `customerName`, `phone`
- `guests` (integer >= 1)
- `table` (Table ref, required, auto-assigned by the server)
- `startsAt` (Date, required), `durationMinutes` (integer, default 60),
  `endsAt` (Date, computed and stored as `startsAt + durationMinutes`)
- `status` enum `['confirmed', 'seated', 'completed', 'cancelled', 'no-show']`,
  default `'confirmed'`
- `notes`, `cancelledAt` (Date, optional)
- Index: `{ table: 1, startsAt: 1, endsAt: 1, status: 1 }`

### Order

- `type`: `'delivery' | 'dine-in'`
- `reservation` (ObjectId ref `Reservation`, required for dine-in, null for delivery)
- `table` (ObjectId ref `Table`, optional) + `tableNumber` snapshot string
- `deliveryAddress`: `{ street, city, area, note }` (required only for delivery)
- `deliveryFee` (integer poisha, default 0; free for now, admin can turn it on
  in settings later) added to totals; total formula becomes
  `subtotal + taxAmount + serviceCharge + deliveryFee - discountAmount`
- `payment.method` enum `['card', 'online', 'cash']`, default `'cash'`;
  `payment.status` enum `['pending', 'paid', 'refunded']`, default `'pending'`;
  `payment.transactionId`, `payment.paidAt`
- `status`: `pending -> confirmed -> preparing -> ready -> completed`;
  delivery `ready` is shown as "Out for Delivery"
- `statusHistory`: `{ status, changedAt }` entries

### Table

- `number` (unique), `seats`, `status` (`available | occupied | reserved`),
  `isActive` (boolean, default true)
- `bookingVersion` (integer, default 0) used as the per-table lock inside the
  booking transaction
- Booking availability is computed from reservations; `Table.status` is only
  the live floor-plan state.

### RestaurantSetting additions

- `deliveryFeeEnabled` (boolean, default false) and `deliveryFee` (integer
  poisha, default 0) so admin can turn on a delivery charge later
- `reservationDurationMinutes` (integer, default 60)
- `reservationBufferMinutes` (integer, default 15)

## 3. Availability rule (core logic)

A table is free for a new booking when:

- `table.seats >= guests`
- `table.isActive === true`
- No reservation on that table with `status` not in
  `['cancelled', 'no-show', 'completed']` and overlapping effective time
  (including the 15-minute buffer):

```text
newStart = startsAt
newEnd   = startsAt + durationMinutes + bufferMinutes
existing effective end = existing.endsAt + bufferMinutes

conflict when existing.startsAt < newEnd AND (existing.endsAt + bufferMinutes) > newStart
```

Auto-assign: query candidate tables sorted by `seats` ascending (smallest
fitting table first); pick the first with no conflicting reservation.

### Preventing double-booking under concurrent requests

The overlap query, the table pick and the insert run in one MongoDB transaction
that also updates the chosen `Table` (`$inc: { bookingVersion: 1 }`). Two
customers booking the same table at the same moment conflict on that write; the
loser retries and re-checks.

## 4. Status transitions

### Reservation

`confirmed -> seated -> completed`

- `confirmed -> cancelled`
- `confirmed -> no-show` (after grace period, e.g. 15 min past `startsAt`)

### Order

`pending -> confirmed -> preparing -> ready -> completed`

- `pending/confirmed/preparing -> cancelled`

Rules enforced on the server, not only in the UI.

## 5. API shape this leads to (next task, for context)

- `GET /api/v1/tables/availability?date=&time=&guests=` -> free tables
- `POST /api/v1/reservations` -> validates slot, auto-assigns table, returns
  table number (accepts optional pre-order items)
- `PATCH /api/v1/reservations/:id/status` -> seat / complete / cancel / no-show
- `POST /api/v1/orders` -> delivery / dine-in (server calculates totals)
- `PATCH /api/v1/orders/:id/status` -> validated transitions
- `GET /api/v1/orders` / `GET /api/v1/reservations` -> paginated admin lists

## 6. Edge cases to decide at implementation time

- Reservation in the past: reject.
- Party larger than the biggest active table: return "no table fits, try
  another time".
- Cancelling a reservation frees the slot and cancels/marks the linked dine-in
  order (only allowed before food is `preparing`).
- Delivery order cannot reference a reservation; dine-in order must reference a
  confirmed/seated reservation.
- Tax and service % come from `RestaurantSetting`; delivery fee stays 0 while
  `deliveryFeeEnabled` is false.

## 7. Decisions (final)

1. Takeaway: removed - only Delivery + Dine-In.
2. Booking time: customer picks any start date/time; duration 60 minutes.
3. Table selection: server auto-assigns the smallest free table that fits;
   customer receives the table number.
4. Reservation confirmation: instant `confirmed`.
5. Pre-order: allowed - customer can add food to a reservation (optional).
6. Dine-in payment: default pay at restaurant (`cash` + `pending`), prepay
   online still possible through `payment`.
7. Delivery fee: free for now (0); admin can enable/set it in settings later.
8. Cleaning buffer: 15 minutes between bookings on the same table.
