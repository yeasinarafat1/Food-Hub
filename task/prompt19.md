# Task 19: Require sign-in to place an order (no guest orders)
Status: Done
Date: 2026-12-17

## Request
"Guest should not order" — placing an order must require a signed-in account. Guests may still browse the menu, keep a client-side bag and see totals, but cannot submit an order; they are asked to sign in (or create an account) first. Requested together with Task 18 and approved as "fix this then implement".

## Analysis
Current state:
- `POST /api/v1/orders` is mounted with `optionalAuthenticate` (`src/routes/order.router.js`), so a request without a Bearer token creates a guest order with `customer: null`.
- `createOrder` in `src/services/order.service.js` writes `customer: user?.id ?? null` and only applies the reservation-ownership rule when `reservation.customer` exists and `user?.role === "customer"`.
- `POST /api/v1/orders/quote` is public price calculation (no order is stored) — keep it public so the bag totals still show for guests.
- Client `client/src/pages/customer/MenuPage.jsx` renders the whole checkout form (order type, delivery/dine-in, contact, payment, Place Order) for guests; only Dine-In is gated today, and the guest flow shows a "Sign in before ordering to track your orders" note after placing.
- Guest table reservations stay as they are (out of scope: the request was about ordering).
- `optionalAuthenticate` is still used by the reservations router; remove it only from the orders router.

Edge cases and risks:
- Client must not lose the cart when a guest follows the sign-in link; the cart lives in `CartProvider` above the router, and `/signin` returns to `state.from` (set `/menu#checkout` from the guest prompt so the user lands back at checkout).
- Old guest orders in a local DB are unaffected and still readable by staff; the "non-customer accounts may place orders" behaviour stays (any signed-in role can order and is linked to their account).
- Expired/invalid Bearer tokens already return 401 via `authenticate` (no silent guest fallback).
- Tests in `test/orders.test.js` currently place orders without a token in several places; they must be updated to sign in and a new assertion must confirm the 401 for guests.

## Plan
1. `src/routes/order.router.js`: change `POST /` middleware from `optionalAuthenticate` to `authenticate`; drop the now-unused import.
2. `src/services/order.service.js` `createOrder`: require `user.id` (defensive 401 `AppError` if missing), always store `customer: user.id`, simplify the ownership check to `user.role === "customer"`.
3. `client/src/pages/customer/MenuPage.jsx`:
   - when there is no `accessToken`, render a sign-in prompt card instead of the checkout form (icon, "Sign in to place your order", Sign in link to `/signin` with `state: { from: '/menu#checkout' }`, Create account link to `/signup`, note that your bag is kept);
   - guard `placeOrder` with `if (!accessToken) return` and add `!accessToken` to the submit `disabled` condition;
   - remove the now-dead guest branches (Dine-In "Sign in" notice and the "Sign in before ordering to track your orders" note — the placed-order panel always offers Track in My Orders).
4. Update `test/orders.test.js`: pass a customer token for all order placements; assert `customer` equals the signed-in user; rename the second diner used for list/search filters and create it with the second customer token; add an explicit test that `POST /api/v1/orders` without a token returns 401 and creates no order (and that `quote` stays public).
5. Verify (`npm test`, client lint/check:pages/build, manual browser check), update `progress.md` (decisions + known issues: guest orders no longer possible), commit.

## Files
- modify: `src/routes/order.router.js` (authenticate instead of optionalAuthenticate on POST /)
- modify: `src/services/order.service.js` (customer always the signed-in user)
- modify: `client/src/pages/customer/MenuPage.jsx` (guest sign-in prompt instead of checkout form)
- modify: `test/orders.test.js` (authenticated order placement + 401 guest assertion)
- modify: `progress.md`

## API and data changes
- `POST /api/v1/orders` now requires `Authorization: Bearer <access token>`; missing/invalid token → `401 { success: false, message: "Authentication required" }` (or the existing invalid-token message). Success shape unchanged; `customer` is always the signed-in user's id.
- All other order endpoints and `POST /api/v1/orders/quote` unchanged. No schema changes.

## New dependencies
None.

## How to verify
- `npm test` at root — existing suites plus updated orders tests pass (guest POST → 401, no order created).
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Manual: as a guest on `/menu` add dishes → bag shows totals but the checkout area shows "Sign in to place your order"; the Place Order form is not rendered. After signing in the form appears and an order succeeds and shows in `/my-orders`.

## Open questions
None blocking; guest reservations are intentionally left unchanged.
