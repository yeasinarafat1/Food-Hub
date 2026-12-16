# Task 15: Fix customer order/reservation ownership when access token expires
Status: Done
Date: 2026-12-17

## Request
"I can't see order history in client side" — orders placed while signed in do not appear in `/my-orders`.

## Analysis
- Local database check found one order: `ORD-20261217-8742` for **Yeasin Arafat** (delivery, paid, preparing) with `customer: null`.
- The customer account `yachenarafath@gmail.com` is `Yeasin Arafat` (`role: customer`, phone `01998675548`) — same person/name/phone.
- `/api/v1/orders/mine` filters by `customer: signed-in user id`, so an order with `customer: null` is treated as a guest order and never appears in My Orders (it does appear in admin Orders).
- Root cause: the 15-minute access token lives only in React state (`AuthProvider` refreshes only on page load). Once it expires, `POST /orders` sends the expired Bearer token. `optionalAuthenticate` currently swallows invalid/expired tokens and continues as a guest, so the order is created with `customer: null` without warning. The same silent downgrade can affect customer reservations (`POST /reservations` uses optional auth), hiding them from My Reservations.
- Existing order also needs a one-time data relink to the customer account.
- Refresh cookie path is `/api/v1/auth` (not sent to `/orders`), so server-side fallback to the refresh cookie is not available without changing cookie scope; fixing this on the client with one-time 401 refresh retry + periodic token refresh is cleaner and does not widen cookie scope.

## Plan
1. **Server (`src/middlewares/auth.js`)**: update `optionalAuthenticate`:
   - No `Authorization` header → continue as guest (`req.user` unset), same as now.
   - Header present and access token valid + user active → attach `req.user`.
   - Header present but token invalid/expired/inactive → `next(new AppError("Invalid or expired access token", 401))` instead of silently creating guest data.
   - Applies to `POST /orders`, `POST /reservations` (and any future optional-auth route).
2. **Client automatic token refresh**:
   - `client/src/services/api.js`: add a registered refresh handler (`setAuthRefreshHandler`) and retry an API request **once** on `401` when the handler returns a fresh access token; skip refresh/retry for `/auth/*` paths to avoid loops. Keep FormData body handling.
   - `client/src/hooks/AuthProvider.jsx`: register handler that calls `refreshOnce()` / `authService.refresh()`, updates `user`/`accessToken` state, returns the new token. Also add a periodic refresh (every 10 minutes while authenticated, and on `visibilitychange` when the tab becomes visible if token is stale) so long-lived tabs rarely hit expiry; clear the interval on sign-out/unmount.
   - `useAuth` context interface unchanged (components still get `accessToken` and re-render with the refreshed token).
3. **Regression tests (`test/orders.test.js` and `test/reservations.test.js`)**:
   - `POST /orders` with an invalid/expired `Authorization` header → 401 and no order created.
   - `POST /reservations` with an invalid `Authorization` header → 401 and no reservation created.
   - No header guest order/reservation still works; valid customer token still attaches `customer`.
4. **Data repair**: relink existing local order `ORD-20261217-8742` (`customerName: Yeasin Arafat`, null customer) to the customer account `yachenarafath@gmail.com` after confirming name/phone match, so it appears in My Orders immediately.
5. **Verify**: `npm test`, client lint/check:pages/build; live browser test by signing in as customer, waiting/forcing an expired access token (or simulating 401) and placing an order — order should attach `customer` and show in `/my-orders`; guest checkout still creates guest order; update `progress.md`/`ROLES.md` if needed, commit.

## Files
- modify: `src/middlewares/auth.js`
- modify: `client/src/services/api.js`
- modify: `client/src/hooks/AuthProvider.jsx`
- modify: `test/orders.test.js`, `test/reservations.test.js`
- modify: `progress.md` (and task status)

## API and data changes
No endpoint shape change. `POST /orders` and `POST /reservations` now return 401 when an invalid/expired Bearer token is sent instead of silently treating the caller as a guest (no header = guest still allowed). Existing local order `ORD-20261217-8742` gets `customer` linked.

## New dependencies
None.

## How to verify
- `npm test` passes.
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Live: signed-in customer order appears in `/my-orders`; guest delivery order still works; expired token request is retried/refreshed transparently (no orphan `customer: null` order).

## Open questions
- OK to relink the existing order `ORD-20261217-8742` to `yachenarafath@gmail.com`? (Name and phone match the customer account.)
