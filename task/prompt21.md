# Task 21: Separate the customer Orders and Reservations sections
Status: Done
Date: 2026-12-17

## Request
"Separate the order and reservation section."

## Analysis
Current state (customer site):
- `/my-orders` (auth-only via `RequireAuth`) is one page with two stacked sections: **My Orders** (live order cards) at the top and **`#reservations`** ("Reserve a Dining Experience" booking form + "My Reservations" list) below. `client/src/pages/customer/OrdersPage.jsx` holds all of the state for both (565 lines).
- Every "Reservations" entry point is an anchor onto that page: navbar `Reservations` (`/my-orders#reservations`, plain link because it is not a real page), footer `Reservations`, three HomePage buttons ("Reserve a Table", "Reserve Your Experience", "Book a Table Now") and the MenuPage dine-in notice ("Reserve a table").
- Because `/my-orders` requires auth, guests who click any reservation link are sent to `/signin` first, even though the reservations API (`POST /api/v1/reservations` with `optionalAuthenticate`) and the form itself still support guest booking ("Booking as a guest — sign in to track reservations.").
- Admin side is already separate: `/admin/orders` (Orders Management) and `/admin/tables` (Dining Floor Plan + reservation management) are different screens. This plan only touches the customer site unless you say otherwise.

Plan: make **Reservations its own customer page** (`/reservations`) with its own nav entry, and leave **My Orders** (`/my-orders`) showing orders only.

Edge cases / notes:
- Making `/reservations` public lets guests book a table again (matching the API + existing guest form copy), while signed-in users also see their "My Reservations" list and prefilled contact fields. If you prefer it sign-in only, it gets `RequireAuth` (see Open questions).
- Deep anchor `id="reservations"` is removed from the orders page; all internal links are updated to `/reservations`, so nothing points at the old anchor.
- Orders page keeps its Refresh button, loading/error/empty states and order cards unchanged.
- `RequireAuth` redirect for `/my-orders` still returns the user to `/my-orders` after sign-in.
- No backend or API changes, no new dependencies.

## Plan
1. Create `client/src/pages/customer/ReservationsPage.jsx`: move the reservation half out of `OrdersPage.jsx` (booking form, availability hook + notice, confirmation panel, guest/signed-in contact fields, "My Reservations" list for signed-in users, toast). Give it its own top section (`Book Your Table` eyebrow + "Reserve a Dining Experience" heading) matching the storefront page rhythm, instead of being a secondary section under orders.
2. Slim `client/src/pages/customer/OrdersPage.jsx` down to orders only: remove reservation imports, state, effects and the `#reservations` markup; keep the existing My Orders header, Refresh, loading/error/empty states and order cards.
3. `client/src/app/router.jsx`: add `<Route path="reservations" element={<ReservationsPage />} />` inside the `CustomerLayout` routes (public; or wrapped in `RequireAuth` per your answer).
4. Update every Reservations link:
   - `CustomerNavbar`: `{ to: '/reservations', label: 'Reservations' }` becomes a real nav page (NavLink active style, no `anchor` flag); mobile menu gets the same.
   - `CustomerFooter`: `Reservations` → `/reservations`.
   - `HomePage`: the three `/my-orders#reservations` buttons → `/reservations`.
   - `MenuPage`: the dine-in "Reserve a table" link → `/reservations`.
5. `client/scripts/render-check.mjs`: update `/my-orders` expected texts (orders only), add `['/reservations', [...]]` with guest auth state.
6. Verify, update `progress.md`, commit.

## Files
- create: `client/src/pages/customer/ReservationsPage.jsx`
- modify: `client/src/pages/customer/OrdersPage.jsx`
- modify: `client/src/app/router.jsx`
- modify: `client/src/components/layout/CustomerNavbar.jsx`
- modify: `client/src/components/layout/CustomerFooter.jsx`
- modify: `client/src/pages/customer/HomePage.jsx`
- modify: `client/src/pages/customer/MenuPage.jsx`
- modify: `client/scripts/render-check.mjs`
- modify: `progress.md`

## API and data changes
None. Existing endpoints unchanged: `GET /api/v1/orders/mine`, `POST /api/v1/orders`, `GET /api/v1/reservations/mine`, `POST /api/v1/reservations`, `GET /api/v1/reservations/availability`.

## New dependencies
None.

## How to verify
- `cd client && npm run lint && npm run check:pages && npm run build`; `npm test` still passes.
- Browser (headless Chrome):
  - guest: navbar "Reservations" opens `/reservations` (active nav style), the booking form + availability check render, no sign-in redirect; `/my-orders` still redirects a guest to `/signin`.
  - signed-in customer (temporary QA account, removed afterwards): `/reservations` shows "My Reservations" + prefilled name/phone and books a table successfully (cleaned up afterwards); `/my-orders` shows only order cards and no reservation section; navbar/footer/home/menu reservation links all land on `/reservations`.
  - no console errors or failed requests beyond the expected guest `/auth/refresh` 401.

## Open questions
1. **Access for `/reservations`:** public so guests can book (my recommendation, matches the API and the existing guest form copy), or sign-in only like `/my-orders`?
2. **Scope:** I read this as the customer site's combined "My Orders + Reservations" page. Did you instead mean something on the admin side (Orders vs Tables & Reservations)? They are already separate pages there.
