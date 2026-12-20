# Task 23: Admin Payments & Expenses backed by real APIs
Status: Done
Date: 2026-12-20

## Request
Replace the demo **Payments & Expenses** admin screen (`/admin/payments`) with real data:
payment transactions and revenue come from real orders, and expenses are stored in MongoDB
and can be added, edited and deleted from the admin panel.

## Analysis
Current state:
- `client/src/pages/admin/PaymentsPage.jsx` uses only `client/src/data/payments.js` demo data
  (summary, transactions, expenses). "Add Expense" changes local state only.
- Payment data already exists on every order: `payment.method` (card/online/cash),
  `payment.status` (pending/paid/refunded), `transactionId`, `paidAt`, `refundId`, `refundedAt`,
  and `total` in poisha. No separate Payment collection is needed.
- The `Expense` model already exists (`title`, `category` enum
  ingredients/utilities/equipment/payroll/other, `amount` integer poisha, `date`, `note`,
  `createdBy`, timestamps, `date` index). No routes or services use it yet.
- The dashboard already defines revenue as `payment.status = "paid"` on non-cancelled orders,
  with the `today | 7d | 30d` range helper inside `order.service.js`.

Important points:
- **Revenue rule** stays the same as the dashboard so the two screens agree: sum of `total`
  for non-cancelled orders with `payment.status = "paid"`, by order `createdAt` in range.
- **Expenses** in range are filtered by the expense `date` (when it was spent), not `createdAt`.
- **Net** = revenue − expenses (can be negative; UI shows it in red).
- **Method breakdown** = share of paid revenue per method (card/online/cash), rounded percentages;
  empty state when there is no paid revenue.
- Money stays integer poisha on the server; the client converts to dollars only in its services
  (same as `services/menu.js` / `services/order.js`). The server never trusts a client total.
- Transactions are a read-only view of orders. "Mark cash paid" and refunds stay on the Orders
  screen (no new payment actions here).

Edge cases:
- Pending cash orders have no `transactionId`: show the order number and "—" for the transaction.
- Refunded payments show a Refunded badge and are excluded from revenue.
- Expense `amount` must be > 0 and ≤ a sane max (10,000,000 poisha = $100,000) to catch typos.
- Expense `date` cannot be in the future (end of today, server time) and defaults to today.
- Invalid/unknown expense id → 404; validation errors → 400 with the existing response shape.

Security / roles (enforced on the server):
- Proposed: **manager and admin** can read payments and read/create/update/delete expenses.
  **staff** gets 403 from the API and the client "Access denied" page, and the sidebar hides
  the item for staff. (See open question 1.)

Risks:
- Moving the range helper out of `order.service.js` touches the dashboard code; covered by the
  existing `orderStats` tests.

## Plan
1. Extract the dashboard range helper (`today | 7d | 30d` → local-midnight start date) from
   `order.service.js` into `src/common/dateRange.js` and reuse it from orders and payments.
2. Add `src/validationSchema/payment.schema.js` (summary range; transactions list query:
   page, limit, method, status, search, range) and `src/validationSchema/expense.schema.js`
   (list query: page, limit, category, search, range; create; update with at least one field).
3. Add `src/services/payment.service.js`:
   - `getPaymentSummary(range)` → revenue, expenses total, net, method breakdown,
     counts of paid / pending / refunded payments in range (one order aggregation + one expense
     aggregation).
   - `listTransactions(query)` → paginated orders (newest first) mapped to transaction rows.
4. Add `src/services/expense.service.js`: list (paginated, filters, newest `date` first),
   create (sets `createdBy`), update, delete; `AppError` 404 for missing ids.
5. Add controllers `payment.controller.js`, `expense.controller.js` and routers
   `payment.router.js`, `expense.router.js` (authenticate + authorize manager/admin);
   mount at `/api/v1/payments` and `/api/v1/expenses` in `src/app.js`.
6. Add server tests `test/payments.test.js` and `test/expenses.test.js` (roles, validation,
   revenue rule with cancelled/refunded/pending orders, range filter, pagination, CRUD, 404).
7. Client services: `client/src/services/payment.js` and `client/src/services/expense.js`
   (poisha ↔ dollars conversion at this boundary).
8. Rebuild `PaymentsPage.jsx` on the existing primitives:
   - Range select (Today / Last 7 days / Last 30 days), drives the summary and both lists.
   - Summary cards: Total Revenue, Total Expenses, Net Profit, Payment Method Breakdown bar.
   - Payment Transactions table: order no., transaction id, customer, method, amount, status
     badge, date; filters for method and status, search, pagination, responsive stacked rows.
   - Expense Records list: category filter chips, search, pagination, Edit and Delete
     (confirm modal) per row.
   - Add/Edit Expense modal: title, category, amount ($), date, note; inline server errors.
   - Loading, empty and error states everywhere; toasts on success.
9. Reduce `client/src/data/payments.js` to UI constants only (category labels, status tones,
   range options); remove the demo summary/transactions/expenses arrays.
10. Role wiring: wrap `/admin/payments` in `RequireRole roles={['manager','admin']}` and hide
    the sidebar item for staff (same pattern as the admin-only Users item).
11. Run checks, update `progress.md`, commit.

## Files
- create: `src/common/dateRange.js` (shared range start helper)
- create: `src/validationSchema/payment.schema.js`, `src/validationSchema/expense.schema.js`
- create: `src/services/payment.service.js`, `src/services/expense.service.js`
- create: `src/controllers/payment.controller.js`, `src/controllers/expense.controller.js`
- create: `src/routes/payment.router.js`, `src/routes/expense.router.js`
- create: `test/payments.test.js`, `test/expenses.test.js`
- create: `client/src/services/payment.js`, `client/src/services/expense.js`
- modify: `src/services/order.service.js` (use the shared range helper; no behavior change)
- modify: `src/app.js` (mount the two routers)
- modify: `client/src/pages/admin/PaymentsPage.jsx` (real data, filters, CRUD)
- modify: `client/src/data/payments.js` (constants only)
- modify: `client/src/app/router.jsx` (manager/admin guard on `/admin/payments`)
- modify: `client/src/components/layout/AdminSidebar.jsx` (hide item for staff)
- modify: `progress.md`

## API and data changes
All responses use `{ success, data }` / `{ success: false, message }`. Money is integer poisha.
All endpoints: `authenticate` + `authorize("manager", "admin")`.

- `GET /api/v1/payments/summary?range=today|7d|30d` (default `30d`)
  → `{ range, revenue, expenses, net, counts: { paid, pending, refunded },
       methods: [{ method: "card"|"online"|"cash", amount, share }] }`
- `GET /api/v1/payments/transactions?page=1&limit=10&range=30d&method=&status=&search=`
  (`search` matches order number, transaction id, customer name)
  → `{ transactions: [{ id, orderNumber, transactionId, customerName, method, status, amount,
       paidAt, refundedAt, createdAt }], pagination }`
- `GET /api/v1/expenses?page=1&limit=10&range=30d&category=&search=`
  → `{ expenses: [{ id, title, category, amount, date, note, createdBy: { id, name } | null,
       createdAt }], pagination }`
- `POST /api/v1/expenses` body `{ title, category, amount, date?, note? }` → 201 `{ expense }`
- `PATCH /api/v1/expenses/:id` body: any subset of the create fields (≥ 1) → `{ expense }`
- `DELETE /api/v1/expenses/:id` → `{ id }`

Schema: no changes to `Expense` or `Order` (amount > 0, max and no-future-date are enforced in
the Zod schemas).

## New dependencies
None.

## How to verify
- Server (repo root): `npm test` — all existing tests plus the new payments/expenses tests pass.
- Client (`client/`): `npm run lint`, `npm run build`, `npm run check:pages` (all routes render
  without warnings).
- Manual, with `npm run dev` in both folders:
  - As admin/manager: `/admin/payments` shows revenue matching the Dashboard for the same range;
    transactions list real orders with correct badges; method/status filters, search and paging
    work; add, edit and delete an expense and see totals and net update.
  - As staff: sidebar has no Payments item, `/admin/payments` shows Access denied, and
    `GET /api/v1/expenses` returns 403.

## Open questions
1. **Roles:** OK that only **manager and admin** can see Payments & Expenses (staff blocked)?
   Alternative: staff can view, only manager/admin can change expenses.
2. **Range options:** Today / 7 days / 30 days (same as the Dashboard) enough, or do you also
   want "This month" or a custom from–to date picker?
3. **Expense delete:** hard delete (proposed) or keep a soft "void" record for audit?
