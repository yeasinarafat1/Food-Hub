# Task 18: Admin Customers screen backed by a real customers API
Status: In progress
Date: 2026-12-17

## Request
"Now let's work on admin customer section" — replace the demo data on the admin Customers screen (`/admin/customers`) with a real API: list registered customers with their order count and total spending, search, paginate, and open a customer profile drawer with contact information and recent order history.

## Analysis
Current state:
- `client/src/pages/admin/CustomersPage.jsx` renders static rows from `client/src/data/customers.js` (5 fake customers with hardcoded histories). No loading, error, empty or pagination states; the toolbar literally says "demo customers".
- There is no customers endpoint on the server. `User` (`role: "customer"`) holds the accounts; `Order` holds `customer` (ObjectId ref, nullable) plus `total`, `status`, `payment.status`, and has an index on `{ customer: 1, createdAt: -1 }`.
- `GET /api/v1/users` is **admin-only** and exists for role/status management; it has no order aggregates. The Customers screen is routed for all staff roles (`STAFF_ROLES` = admin, manager, staff), so customers need their own read-only resource.
- `Order` fields that matter here: `status` (cancelled excluded), `payment.status` (`paid` counts as revenue, matching the dashboard rule in `progress.md`), `total` in poisha.
- `client/src/lib/order.js` already has `ORDER_STATUS_META` (label + tone) and `formatOrderDateTime`; `lib/format.js` has `poishaToAmount` / `formatPoisha`.

Decisions in this plan:
1. **Who counts as a customer:** user accounts with `role: "customer"`. Guest ordering is removed by Task 19 (sign-in required to place an order), and orders placed by staff/manager/admin accounts are not part of this list. Legacy guest orders already in a database stay visible on the Orders screen but are not listed as customers.
2. **Stats definition** (consistent with the dashboard):
   - `totalOrders` = orders for that customer whose `status !== "cancelled"`.
   - `totalSpent` = sum of `total` for that customer's orders where `status !== "cancelled"` **and** `payment.status === "paid"` (poisha integers on the wire).
3. **Sort order:** highest `totalSpent` first, then newest account; `_id` tie-break so pagination is stable.
4. **Access:** `staff`, `manager`, `admin` (read-only, no mutations on this screen). Guests never get here.
5. **Search:** case-insensitive partial match on first name, last name, full name (first + last), email and phone number, with regex escaping (same helper pattern as `user.service.js`).
6. **New domain files** under `src/services|controllers|routes|validationSchema` named `customer.*`, mounted at `/api/v1/customers`, per the "one file per domain" rule in `AGENTS.md`. Files are read-only: GET only.
7. `passwordHash` is never selected or returned.

Edge cases and risks:
- Customers with zero orders must still appear (aggregation starts from `User`, not `Order`).
- Cancelled orders must not inflate order count or spending; unpaid (cash pending) orders count as orders but not spending.
- Invalid ObjectId on the detail route → 404 "Customer not found" (same as `user.service.js`); id of a non-customer account (staff/admin) → 404 (not a customer).
- Aggregation `$lookup` uses `Order.collection.name` rather than a hardcoded collection string.
- Recent order history in the drawer is capped (10 most recent, newest first).
- `render-check.mjs` SSRs every route; the new page must render without warnings when `accessToken` is absent (existing pages already gate effects on `accessToken`).

## Plan
1. Add `src/validationSchema/customer.schema.js`: `listCustomersQuerySchema` (`page` 1+, `limit` 1–50 default 10, `search` trimmed max 100 default ""). ObjectId validation for `:id` can be done in the service with `mongoose.isValidObjectId` (same as `updateUser`).
2. Add `src/services/customer.service.js`:
   - `listCustomers({ page, limit, search })` — one aggregation on `User` (`role: "customer"` + search filter), `$lookup` non-cancelled orders, compute `totalOrders` and `totalSpent`, sort, `$facet` for rows + total count; return `{ customers, pagination }` in camelCase (`id`, `name`, `email`, `phone`, `createdAt`, `totalOrders`, `totalSpent`).
   - `getCustomer(id)` — validate id, load the user with `role: "customer"`, run the same stats for that user, load the 10 most recent non-cancelled orders (`orderNumber`, `status`, `total`, `createdAt`); throw `AppError("Customer not found", 404)` when missing.
3. Add `src/controllers/customer.controller.js` (`listCustomers`, `getCustomer`) returning the standard `{ success: true, data }` shape.
4. Add `src/routes/customer.router.js`: `router.use(authenticate, authorize("staff", "manager", "admin"))`, `GET /` with `validateQuery(listCustomersQuerySchema)`, `GET /:id`.
5. Mount `/api/v1/customers` in `src/app.js`.
6. Add `client/src/services/customer.js`: `listCustomers(params, token)` and `getCustomer(id, token)`, converting `totalSpent` and each order `total` from poisha to dollars with `poishaToAmount`.
7. Rework `client/src/pages/admin/CustomersPage.jsx` to follow the UsersPage/OrdersPage pattern:
   - debounced search, `page`/`limit` (10), loading / error+retry / empty states, `Pagination` in the table card footer, "Showing X of Y customers" toolbar;
   - same columns and responsive classes as now (Customer, Email, Phone `md:max-xl:hidden`, Total Orders, Total Spending, Registered `md:max-xl:hidden`, View Profile);
   - row click or View Profile opens the Drawer, which fetches `getCustomer(id)` on open and shows loading/error, avatar/name/"Customer since", Total Orders and Total Spending stat boxes, Contact Information (email, phone), and Recent Order History using `ORDER_STATUS_META` badges and `formatOrderDateTime`, or "No orders yet" when empty; close resets selection.
   - registered date formatted as `Mon D, YYYY` via a small shared `formatShortDate` helper added to `client/src/lib/format.js`.
8. Add `test/customers.test.js` (node --test, `foodhub_customers_test` DB, same harness as `test/users.test.js`), covering: role guards (401 guest, 403 customer, 200 staff/manager/admin), only `role: "customer"` accounts listed, zero-order customers included, search by name/email/phone, pagination + total, cancelled excluded from counts and spending, pending-payment orders counted as orders but not spending, spending-desc sort, detail payload with recent orders capped at 10 and newest first, 404 for unknown/invalid/non-customer id, no `passwordHash` in any response.
9. Update `progress.md` and commit.

## Files
- create: `src/validationSchema/customer.schema.js` (query schema)
- create: `src/services/customer.service.js` (list + detail aggregation)
- create: `src/controllers/customer.controller.js` (request/response shaping)
- create: `src/routes/customer.router.js` (staff-scoped read routes)
- create: `client/src/services/customer.js` (client API + poisha conversion)
- create: `test/customers.test.js` (API tests)
- modify: `src/app.js` (mount `/api/v1/customers`)
- modify: `client/src/pages/admin/CustomersPage.jsx` (wire to API)
- modify: `client/src/lib/format.js` (add `formatShortDate`)
- modify: `progress.md` (record task)
- delete (pending your OK, see Open questions): `client/src/data/customers.js` (unused demo data)

## API and data changes
New endpoints (all require `Authorization: Bearer <access token>` with role `staff`, `manager`, `admin`):

`GET /api/v1/customers?page=1&limit=10&search=`
```json
{
  "success": true,
  "data": {
    "customers": [
      {
        "id": "…",
        "name": "Elena Rostova",
        "email": "elena@example.com",
        "phone": "+15551234567",
        "createdAt": "2026-12-17T10:00:00.000Z",
        "totalOrders": 3,
        "totalSpent": 12450
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
  }
}
```

`GET /api/v1/customers/:id`
```json
{
  "success": true,
  "data": {
    "customer": {
      "id": "…", "name": "Elena Rostova", "email": "…", "phone": "…",
      "createdAt": "…", "totalOrders": 3, "totalSpent": 12450
    },
    "orders": [
      { "id": "…", "orderNumber": "ORD-20261217-8742", "status": "completed", "total": 3672, "createdAt": "…" }
    ]
  }
}
```
Money fields (`totalSpent`, order `total`) are poisha integers; errors use `{ success: false, message }` via `AppError` (404 for unknown id). No schema changes.

## New dependencies
None.

## How to verify
- `npm test` at the repo root (new `test/customers.test.js` plus existing 45 tests pass).
- `cd client && npm run lint && npm run check:pages && npm run build` — all clean, 17 routes render without warnings.
- Manual (server `npm run dev`, client `npm run dev`): sign in as a staff/admin user and open `/admin/customers`:
  - a signed-up customer with orders appears with the right order count, total spending and registered date;
  - a customer with no orders appears with 0 / $0.00;
  - search narrows the list, clearing search restores it; pagination appears when > 10 customers;
  - opening a profile shows contact info, stats and recent orders; a cancelled order is absent; a cash order whose payment is still pending counts as an order but not in spending;
  - signing in as a customer account and visiting `/admin/customers` is blocked by the route guard; calling the API directly as a customer returns 403.

## Approval
Approved by the user's message "guest should not order fix this then implement": guest ordering is blocked first (Task 19), then this plan is implemented. Customers = registered `role: "customer"` accounts.

## Open questions
1. **Deleting the old demo file:** may I delete `client/src/data/customers.js` once the page no longer imports it, or keep it for now like the other unused demo files? (Kept for now unless you confirm.)
2. **Inactive customers:** listed too (recommended, they still have order history); the drawer shows an "Inactive" badge.
