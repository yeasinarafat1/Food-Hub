# Task 16: Attach storefront orders to any signed-in user
Status: Done
Date: 2026-12-17

## Request
"the order should be created on behalf of the logged in user not a fixed user"

## Analysis
- There is **no fixed/hardcoded user** in the order code. The earlier change that linked `ORD-20261217-8742` to `yachenarafath@gmail.com` was a one-time data repair for that existing orphan order; new orders read the user from the request's Bearer token.
- However `src/services/order.service.js` currently does:
  `customer: user?.role === "customer" ? user.id : null`
  So if a signed-in `admin`, `manager` or `staff` user places an order from `/menu` (for example the admin account used while testing), the order is saved as a guest order with `customer: null` and does not appear in that user's My Orders.
- `/api/v1/orders/mine` already filters by `customer: signed-in user id`, so it works for any role once the order is attached.
- Customer reservations deliberately attach only to customers (`reservation.controller.js` keeps `customerId: req.user?.role === "customer" ? req.user.id : null`) because admins/staff create reservations on behalf of guests in `/admin/tables`; that should stay unless you want admin-created reservations linked to the admin too.

## Plan
1. `src/services/order.service.js`: change order creation to attach the signed-in user regardless of role:
   `customer: user?.id ?? null` (guests with no token remain `customer: null`).
2. Tests (`test/orders.test.js`): update the staff-token order assertion to expect `order.customer === staffUser.id`; add a check that `GET /api/v1/orders/mine` with the staff token returns that order; keep guest order assertion `customer: null`.
3. Docs (`ROLES.md`, `progress.md`): state that any signed-in user placing a storefront order is linked to their account; guest orders are unlinked; admin-created reservations remain guest reservations.
4. Verify: `npm test`, client lint/check:pages/build; live check by signing in as a staff/admin user, placing a storefront order, seeing it attached in DB and in `/my-orders`; commit.

## Files
- modify: `src/services/order.service.js`
- modify: `test/orders.test.js`
- modify: `ROLES.md`, `progress.md`, `task/prompt16.md`

## API and data changes
No endpoint or schema changes. Order `customer` is now set from the signed-in user's token for any role, instead of only `customer` role.

## New dependencies
None.

## How to verify
- `npm test` passes (staff/admin order gets customer id, `/orders/mine` returns it, guest still null).
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Live test if needed with a temporary staff/admin login.

## Open questions
- Keep admin-created reservations in `/admin/tables` unlinked (guest bookings), or also link those to the admin user? (Default: keep them unlinked.)
