# Task 22: Let admin/staff accounts order food like customers
Status: Done
Date: 2026-12-18

## Request
"even admin area should also treat as customer, they can also order food" — admin, manager and staff accounts should be able to use the customer ordering flow (delivery or dine-in), have their orders and storefront reservations linked to their own account, and reach it from the admin shell.

## Analysis
Current state (from code):
- Backend order creation already links any signed-in role to the order (`createOrder` stores `customer: user.id`; `GET /orders/mine` filters by that id). Delivery ordering from `/menu` already works for admin/staff/manager, and `/my-orders` is open to any signed-in user.
- Gap 1 — dine-in for admin/staff: `src/controllers/reservation.controller.js` sets `customerId` only when `req.user.role === "customer"`, so a reservation booked from the storefront while signed in as admin/staff/manager is saved with `customer: null`. It therefore never shows in "My Reservations" or in the `/menu` dine-in reservation picker, so admin/staff cannot place a dine-in order. The role check exists because `/admin/tables` "New Reservation" uses the same `POST /reservations` endpoint to book on behalf of a guest and must stay unlinked.
- Gap 2 — discoverability: after sign-in staff roles land on `/admin/dashboard`, and the admin sidebar/topbar has no link to the storefront (`/menu`) or `/my-orders`. On the customer navbar, a signed-in staff user sees their name + "My Orders" but no link back to the admin shell.
- Gap 3 — ownership rule in `src/services/order.service.js`: the "you can only order for your own reservation" check only runs when `user.role === "customer"`. With self-reservations now linked for staff roles, this should apply to every role so a staff token cannot order against another user's linked reservation.

Important points / edge cases:
- The storefront already sends the Bearer token to `POST /reservations` when signed in (`optionalAuthenticate`), and `GET /reservations/mine` works for any signed-in user.
- Distinguish storefront self-booking from admin-panel guest booking with an explicit optional boolean field `forSelf` on `POST /reservations` (default `false`). The storefront `ReservationsPage` sends `forSelf: true` when a token is present; `/admin/tables` does not send it, so admin-created guest reservations stay unlinked (`customer: null`). Customers remain attached automatically as today.
- Orders placed by admin/staff/manager still show up in `/admin/orders` (all orders) and are counted on the dashboard like any other order. They are not added to the admin Customers list, which stays "accounts with role customer" (see open question 2).
- Unlinked guest reservations (`customer: null`) keep the existing behaviour: any signed-in user who has the reservation id can attach a dine-in order to it; only reservations owned by someone else are rejected.
- No schema changes: `Reservation.customer` already accepts any User reference, `Order.customer` already stores any signed-in user.

## Plan
1. `src/validationSchema/reservation.schema.js`: add optional `forSelf: z.boolean().optional().default(false)` to `createReservationSchema`.
2. `src/controllers/reservation.controller.js`: set `customerId` when the request has a signed-in user AND (`req.user.role === "customer"` OR `req.body.forSelf === true`); otherwise `null`. `/admin/tables` bookings stay guest reservations.
3. `src/services/order.service.js` (`createOrder`): apply the reservation ownership check to every role: if `reservation.customer` is set and does not equal `user.id`, throw 403 `"You can only order for your own reservation"`.
4. `client/src/pages/customer/ReservationsPage.jsx`: include `forSelf: true` in the create payload when `accessToken` exists (any role), so storefront reservations are saved to My Reservations for staff/admin too.
5. `client/src/components/layout/AdminSidebar.jsx`: add a "Customer View" nav group with two links — "Order Food" → `/menu` and "My Orders" → `/my-orders` — visible to every staff role (closes the mobile drawer via existing `onClose`).
6. `client/src/components/layout/CustomerNavbar.jsx`: when the signed-in user has a staff role (`isStaffRole(user.role)`), show an "Admin" link to `/admin/dashboard` on desktop and mobile so they can switch back.
7. Tests:
   - `test/reservations.test.js`: staff booking with `forSelf: true` is linked to the staff user and appears in `/reservations/mine`; staff booking without `forSelf` (admin-panel style) keeps `customer: null`; customer booking unchanged.
   - `test/orders.test.js`: a staff/admin user can place a dine-in order against their own linked reservation; another user's token gets 403 for that reservation; delivery ordering by admin/staff still works.
8. Update `ROLES.md` (capabilities matrix + reservations/orders API notes) and `progress.md` (state, task table, decisions); verify with `npm test`, `cd client && npm run lint && npm run check:pages && npm run build`; commit.

## Files
- modify: `src/validationSchema/reservation.schema.js` (optional `forSelf` flag)
- modify: `src/controllers/reservation.controller.js` (link storefront self-bookings for any signed-in role)
- modify: `src/services/order.service.js` (ownership check for every role)
- modify: `client/src/pages/customer/ReservationsPage.jsx` (send `forSelf: true` when signed in)
- modify: `client/src/components/layout/AdminSidebar.jsx` (Customer View links: Order Food, My Orders)
- modify: `client/src/components/layout/CustomerNavbar.jsx` (Admin link for staff roles)
- modify: `test/reservations.test.js`
- modify: `test/orders.test.js`
- modify: `ROLES.md`, `progress.md`, `task/prompt22.md`

## API and data changes
- `POST /api/v1/reservations` accepts an optional boolean `forSelf` (default `false`). Behaviour:
  - guest (no token) → reservation stored with `customer: null` (unchanged).
  - `customer` role → `customer` set to the signed-in user (unchanged).
  - `staff` / `manager` / `admin` with `forSelf: true` → `customer` set to the signed-in user (new).
  - `staff` / `manager` / `admin` without `forSelf` (admin panel) → `customer: null` (unchanged).
- `POST /api/v1/orders` (dine-in): returns 403 when the referenced reservation has a `customer` other than the signed-in user, for every role (previously only enforced for `customer`). Request/response shapes unchanged.
- No model/schema changes, no new endpoints.

## New dependencies
None.

## How to verify
- `npm test` at the workspace root — reservation and order suites cover staff self-booking, admin-panel guest booking, staff dine-in order on own reservation, and 403 on someone else's reservation.
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Manual: sign in as the admin account → admin sidebar shows "Order Food" and "My Orders"; "Order Food" opens `/menu` (signed in as admin) → add a dish → Delivery order succeeds and appears in `/my-orders` and `/admin/orders`. On `/reservations` as admin, book a table → it appears under My Reservations → on `/menu` choose Dine-In, pick that reservation, place order → succeeds. Create a reservation via `/admin/tables` "New Reservation" → it stays unlinked (does not appear in the admin's My Reservations). Customer navbar on the storefront shows an "Admin" link back to `/admin/dashboard` for staff roles.

## Open questions
1. **Where should "order food" live for admins?** My plan links from the admin sidebar to the existing customer storefront (`/menu`) rather than building a separate ordering screen inside `/admin`. Is that what you want, or do you want an order form rendered inside the admin area itself?
2. **Should admin/staff accounts appear in the admin Customers screen** when they have placed orders? My default is no — Customers stays limited to `role: "customer"` accounts; admin/staff orders are still visible in `/admin/orders`.
