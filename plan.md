# Order Management Plan

Status: Draft for discussion (no code written yet)
Date: 2026-12-16

## 1. Two customer flows

### A. Home delivery (`type: 'delivery'`)

1. Customer picks dishes -> cart -> chooses Delivery.
2. Enters name, phone, delivery address, payment method (cash on delivery or online).
3. Server recalculates subtotal, tax, delivery fee, total (poisha) - never trusts client prices.
4. Order created `pending`; kitchen/admin moves it through statuses.
5. Table/reservation is not involved.

### B. Dining with table reservation (`type: 'dine-in'`)

1. Customer picks date, start time, and party size.
2. Server checks table availability for a 1-hour slot (`[start, start + 60 min)`).
3. Only tables with `seats >= guests` and no overlapping booking are returned.
4. Customer picks a table (or server auto-assigns smallest fitting free table) -> reservation created.
5. Optionally pre-orders food on that reservation, or orders when seated.
6. The dine-in `Order` references the reservation/table; payment either prepaid or at the restaurant.

### Takeaway (existing in UI)

The UI/mockups also have Takeaway. Recommendation: keep it as a third order type
(no table, no address) instead of removing existing screens. Confirm if you only
want two options.

## 2. Model changes (vs `task/prompt7.md`)

### Reservation

- `customer` (User ref, optional for guests), `customerName`, `phone`
- `guests` (integer >= 1)
- `table` (Table ref, required)
- `startsAt` (Date, required), `durationMinutes` (default 60),
  `endsAt` (Date, computed and stored)
- `status`: `pending -> confirmed -> seated -> completed`, with `cancelled`
  and `no-show` as exits
- `notes`, optional pre-order items or reference to the linked `Order`
- Index: `{ table: 1, startsAt: 1, endsAt: 1, status: 1 }`

### Order

- `type`: `'delivery' | 'dine-in' | 'takeaway'`
- `reservation` (ObjectId ref `Reservation`, optional; required for dine-in)
- `deliveryAddress`: `{ street, city, area, note }` (required only for delivery)
- `deliveryFee` (integer poisha, default 0) added to totals; total formula becomes
  `subtotal + tax + serviceCharge + deliveryFee - discount`
- `payment.status`, `payment.method`, `payment.transactionId`
- `status`: as before; for delivery `ready` displays as "Out for Delivery", or
  add an `out-for-delivery` status if preferred

### Table

- Keep `status` for the live floor plan (`available | occupied | reserved`), but
  **booking availability is computed from reservations**, not from `Table.status`.
- `Table.status` is updated when a reservation is seated/completed, or derived
  from active reservations.

## 3. Availability rule (core logic)

A table is free for a new booking when:

- `table.seats >= guests`
- `table.isActive` (if disabling a broken table is wanted)
- No reservation on that table with `status` not in
  `['cancelled', 'no-show', 'completed']` and overlapping time:

```text
existing.startsAt < new.endsAt  AND  existing.endsAt > new.startsAt
```

### Preventing double-booking under concurrent requests

The overlap query and the insert run in one MongoDB transaction that also touches
the `Table` document (`$inc: { bookingVersion: 1 }`). Two customers booking the
same table at the same moment conflict on that write; the loser retries and
re-checks. MongoDB cannot enforce time-range uniqueness with an index alone.

### Optional cleaning buffer

Example: a 15-minute gap between bookings - one constant if wanted.

## 4. Status transitions

### Reservation

`pending -> confirmed -> seated -> completed`

- `pending/confirmed -> cancelled`
- `confirmed -> no-show` (after grace period, e.g. 15 min)

### Order

`pending -> confirmed -> preparing -> ready -> completed`

- `pending/confirmed/preparing -> cancelled` (existing plan)

Rules enforced on the server, not only in the UI.

## 5. API shape this leads to (next task, for context)

- `GET /api/v1/tables/availability?date=&time=&guests=` -> free tables
- `POST /api/v1/reservations` -> validates slot + creates booking (optional pre-order)
- `PATCH /api/v1/reservations/:id/status` -> confirm / seat / complete / cancel / no-show
- `POST /api/v1/orders` -> delivery / takeaway / dine-in (server calculates totals)
- `PATCH /api/v1/orders/:id/status` -> validated transitions
- `GET /api/v1/orders` / `GET /api/v1/reservations` -> paginated admin lists

## 6. Edge cases to decide

- Reservation in the past, or start time not on a slot boundary (e.g. 7:07 PM):
  allow arbitrary times or round to 30/60-minute slots?
- Party larger than any table: return "no table fits, try another time".
- Cancelling a reservation frees the slot and cancels/marks the linked dine-in
  order (only allowed before food is `preparing`).
- Delivery order cannot reference a reservation; dine-in order must reference a
  confirmed/active reservation.
- Currency/tax: tax and service % come from `RestaurantSetting`; delivery fee
  stays an integer poisha field (fixed now; say if zones are wanted later).

## 7. Decisions needed before updating task 7

1. Keep **Takeaway** as a third option, or only Delivery + Dine-In?
2. Booking slots: fixed 1-hour slots (e.g. 7:00-8:00, 8:00-9:00) or any start
   time with 1-hour duration?
3. Table selection: customer picks from available tables, or system auto-assigns?
4. Reservation confirmation: instant `confirmed`, or stays `pending` until admin
   confirms?
5. Can customers pre-order food with a reservation, or order only after seating?
6. Payment for dine-in: pay at restaurant or prepay online?
7. Delivery fee now: fixed amount, or leave 0 until pricing is decided?
8. Cleaning buffer between bookings (0 or 15 min)?
