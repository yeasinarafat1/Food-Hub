# Task 13: Reservations API + customer booking with availability check + admin reservation management
Status: Done
Date: 2026-12-17

## Request
Wire table reservations end to end. On the customer side, replace the demo reservation form with a real date picker and time selection that checks whether the chosen time is available before booking. On the admin side, make the Tables & Reservations screen create real reservations and manage existing ones (status updates), and back the floor plan with real tables.

## Analysis
- `Reservation`, `Table` and `RestaurantSetting` models already exist (`src/models/`). `plan.md` defines the booking rule: 60-minute slot + 15-minute cleaning buffer, smallest fitting active table auto-assigned, instant `confirmed`, status flow `confirmed -> seated -> completed` plus `confirmed -> cancelled | no-show`, `no-show` only after a 15-minute grace period.
- Today the customer form on `/my-orders#reservations` (`OrdersPage.jsx`) is a static demo (`time` text input, `Confirm` only sets local state), and the admin `TablesPage.jsx` uses demo `TABLES` / `RESERVATIONS` arrays; Add Table and New Reservation mutate local state only.
- There is no tables or reservations service/router/validation on the server yet, and no seeded tables in the database.
- **Transaction note:** local MongoDB runs as a standalone server (`setName: null`), so Mongoose transactions cannot run. Instead of the transaction in `plan.md`, double-booking will be prevented with an atomic per-table booking lock on the `Table` document: new hidden fields `bookingLockId` and `bookingLockUntil` (10s expiry, crash-safe), acquired with `findOneAndUpdate` only when `isActive` and the lock is free/expired, followed by the conflict check + reservation insert, then the lock is released and `bookingVersion` incremented. Concurrent requests retry other candidate tables and fail with 409 when none is free. Covered by a concurrency test.
- Guests may book without signing in (`customer: null`); a signed-in customer is attached to the reservation and can list their own reservations. Admin/staff create reservations on behalf with a customer name and phone.
- Time slots are shown in the browser's local time and sent as ISO timestamps; the server stores UTC Date values. Availability shown before submit is advisory; `POST` re-checks atomically.
- No online payment/pre-order on reservations in this task; `notes` are supported. Cancellation by the customer themselves is out of scope (admin/staff only).

## Plan
1. **Model tweak (`src/models/Table.js`)**: add hidden lock fields `bookingLockId` (String, default null, `select: false`) and `bookingLockUntil` (Date, default null, `select: false`). Keep existing indexes.
2. **Seed tables**: `src/scripts/seedTables.js` + `npm run seed:tables`, idempotent, creates T-01..T-08 with seats 4,2,4,6,2,4,8,4, active and available.
3. **Optional auth middleware**: add `optionalAuthenticate` in `src/middlewares/auth.js` (attaches `req.user` when a valid active Bearer token is present; otherwise continues as guest; does not fail invalid/expired tokens).
4. **Validation (`src/validationSchema/reservation.schema.js`)**:
   - `createReservationSchema`: `customerName` 2–80, `phone` required trimmed, `guests` int 1–20, `startsAt` ISO datetime, `notes` max 300 optional default `""`.
   - `availabilityQuerySchema`: `startsAt` ISO datetime, `guests` int 1–20.
   - `listReservationsQuerySchema`: `page`, `limit` (max 100), `status` enum, `search`, `from`/`to` ISO, `sort` (`asc` default / `desc`).
   - `updateReservationStatusSchema`: `status` enum of the 5 statuses.
   - `table.schema.js`: create table (`number` 1–10, `seats` int 1–50), update status (`available | occupied | reserved`).
5. **Tables module** (`src/services/table.service.js`, `controller`, `router` under `/api/v1/tables`):
   - `GET /` (staff+) list with optional `status`/`isActive` filters, sorted by number.
   - `POST /` (manager/admin) create; duplicate number 409.
   - `PATCH /:id` (staff+) live `status` update only (floor plan cycle).
6. **Reservations module** (`src/services/reservation.service.js`, `controller`, `router` under `/api/v1/reservations`):
   - `GET /availability?startsAt=&guests=` (public): validates future time, reads duration/buffer from `RestaurantSetting` (fallback 60/15), returns `{ available, startsAt, endsAt, table: { id, number, seats } | null }` using the same smallest-fitting-free logic as booking.
   - `POST /` (`optionalAuthenticate`, public): validates future start, acquires table lock, re-checks conflicts (`startsAt < newStart + duration + buffer` and `endsAt + buffer > newStart`, status not in cancelled/no-show/completed), inserts `confirmed` reservation with `endsAt`, releases lock, returns 201 with table; 409 `No table available for that time` when none fits.
   - `GET /mine` (`authenticate`): signed-in user's own reservations, soonest first, with table info.
   - `GET /` (`authenticate` + `authorize('staff','manager','admin')`): paginated list with status/search (name or phone)/from/to filters, table populated, sorted by `startsAt`.
   - `PATCH /:id/status` (`authenticate` + `authorize('staff','manager','admin')`): enforce transitions `confirmed -> seated | cancelled | no-show`, `seated -> completed`; invalid transition 400/409; `cancelled` sets `cancelledAt`; `no-show` rejected before `startsAt + 15 min`; completed/cancelled/no-show are terminal.
   - Response shape: `{ id, customerName, phone, guests, startsAt, endsAt, durationMinutes, status, notes, table: { id, number, seats } | null, customer, cancelledAt, createdAt }`.
7. **Tests (`test/reservations.test.js`)** on `foodhub_reservations_test`:
   - availability picks the smallest fitting table, respects seat count, buffer overlap and inactivity, rejects past times;
   - booking creates confirmed reservation with table; guest vs signed-in customer (`/mine`); full slot 409; concurrency `Promise.all` on one fitting table gives one 201 and one 409; cancelled slot can be re-booked;
   - role checks for list/status/tables routes; filters, search, pagination; status transitions incl. no-show grace period and terminal states;
   - tables create duplicate 409, status patch.
8. **Client services/helpers**:
   - `client/src/services/reservation.js`: `checkAvailability`, `createReservation`, `listMyReservations`, `listReservations`, `updateReservationStatus`.
   - `client/src/services/table.js`: `listTables`, `createTable`, `updateTableStatus`.
   - `client/src/lib/reservation.js`: time slot list (11:00–22:00 every 30 min), guest options 1–12, date helpers (`toDateInputValue`, `buildStartsAt` from date+time in local time), display formatters (`formatReservationDate`, `formatReservationTime`), status labels/tones.
9. **Customer reservation UI (`client/src/pages/customer/OrdersPage.jsx`)**:
   - Replace demo form: prefill name/phone from signed-in user when available; `<input type="date">` with `min` today; time slot `<select>`; guests `<select>` (1–12 numeric); notes.
   - Live availability check when date/time/guests change: status line "Checking availability…" / "Table T-04 for 6 seats is available" / "No table available for that time — try another slot"; submit disabled until an available result; server errors (409/400) shown inline and trigger re-check.
   - On success show a confirmation panel with reservation id, date/time, guests and assigned table number, reset availability, and refresh "My Reservations".
   - Signed-in customers see an upcoming "My Reservations" list (date/time, table, guests, status badge); guests are allowed to book.
10. **Admin Tables & Reservations (`client/src/pages/admin/TablesPage.jsx`)**:
    - Floor plan from `GET /api/v1/tables` with loading/error states; click table cycles status through the API (staff+); Add Table modal posts to the API (shown to manager/admin only, duplicate number error inline).
    - Real reservations management section: search (name/phone), status filter chips, pagination, responsive rows showing customer, phone, date/time, table, guests, notes and status badge; action buttons per allowed transition (Seat, Complete, Cancel, No-show) with confirm modal for Cancel/No-show; errors via toast/inline.
    - New Reservation modal uses the same date/time/guests availability check as the customer form and shows the auto-assigned table before submitting; POSTs to the API as staff.
    - Remove demo `TABLES`/`RESERVATIONS` imports from the page.
11. **Docs/checks**: update `client/scripts/render-check.mjs` expectation for `/admin/tables` (loading/heading text), `ROLES.md` (reservations/tables endpoints), `AGENTS.md` if needed for `seed:tables`, `progress.md`.

## Files
- modify: `src/models/Table.js` (lock fields)
- create: `src/validationSchema/reservation.schema.js`, `src/validationSchema/table.schema.js`
- create: `src/services/table.service.js`, `src/services/reservation.service.js`
- create: `src/controllers/table.controller.js`, `src/controllers/reservation.controller.js`
- create: `src/routes/table.router.js`, `src/routes/reservation.router.js`
- modify: `src/middlewares/auth.js` (optionalAuthenticate)
- modify: `src/app.js` (mount routers)
- create: `src/scripts/seedTables.js`; modify `package.json` (`seed:tables`)
- create: `test/reservations.test.js`
- create: `client/src/services/reservation.js`, `client/src/services/table.js`, `client/src/lib/reservation.js`
- modify: `client/src/pages/customer/OrdersPage.jsx`
- modify: `client/src/pages/admin/TablesPage.jsx`
- modify: `client/scripts/render-check.mjs`, `ROLES.md`, `progress.md`
- possibly remove unused `client/src/data/tables.js` entries only if nothing imports them (check first)

## API and data changes
Public/optional-auth: `GET /api/v1/reservations/availability`, `POST /api/v1/reservations`.
Customer auth: `GET /api/v1/reservations/mine`.
Staff/manager/admin: `GET /api/v1/reservations`, `PATCH /api/v1/reservations/:id/status`, `GET /api/v1/tables`, `PATCH /api/v1/tables/:id`.
Manager/admin: `POST /api/v1/tables`.
New Table hidden fields: `bookingLockId`, `bookingLockUntil`. No response shape change for existing endpoints.

## New dependencies
None.

## How to verify
- `npm run seed:tables` then `npm test` (all suites incl. new reservations tests).
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Live in headless Chrome: customer picks date/time, availability line updates, unavailable slot disables submit, booking returns assigned table, My Reservations shows it; admin sees the reservation, can Seat/Complete/Cancel/No-show, create a reservation from admin, see errors when slot is full; floor plan loads from DB.

## Open questions
- Time slots 11:00–22:00 every 30 min and party size 1–12 for the UI: OK?
- Keep customer self-cancel out of scope (staff/admin manage status) — confirm.
