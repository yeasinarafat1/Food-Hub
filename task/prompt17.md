# Task 17: Real data for the admin dashboard widgets (recent orders + remaining demo cards)
Status: Done
Date: 2026-12-17

## Request
"In dashboard there is an option recent order, it now contains dummy data." Also, from the
previous message: make the change in the admin sidebar "and one more".

## Analysis
Current state, checked in the code and against the running API:

- **Recent Orders is already real, but uncommitted.** The working tree (not `HEAD`) already
  replaces the dummy `RECENT_ORDERS` table with `orderService.listOrders({ limit: 5 })`, with
  loading, error + Try again and empty states. Verified: logged in as the `.env` admin against
  `http://localhost:5001` and `GET /api/v1/orders?limit=5` returns 2 real orders
  (`ORD-20261217-5848`, `ORD-20261217-8742`), so the card will render those.
  `git status` shows `DashboardPage.jsx`, `AdminSidebar.jsx` and `OrdersPage.jsx` modified but
  never committed by the interrupted session.
- **The admin sidebar is already real too.** The hardcoded `badge: 8` is replaced by a live
  uncompleted-orders count, refreshed on navigation and on the new `orders:changed` event that
  `OrdersPage` fires after a status change or payment update.
- **What is still dummy on `/admin/dashboard`:**
  - KPI row: Total Revenue `$28,750`, Orders `142`, Total Customers `820` (only Uncompleted is real).
  - Revenue Overview chart (`REVENUE_SERIES`, labelled "Demo data").
  - Order Status donut (hardcoded 37/28/22/13 and "142 orders").
  - Popular Dishes (`POPULAR_DISHES`).
  - Low Stock Alerts (`LOW_STOCK_ALERTS`).
  - `RECENT_ORDERS` in `client/src/data/dashboard.js` is now dead code (no importer left).
- **Low Stock Alerts cannot be real yet:** there is no stock/quantity field used anywhere and no
  ingredients API. Leave it as demo (and keep its label), or hide the card — see open questions.

## Plan
1. Remove the dead `RECENT_ORDERS` export from `client/src/data/dashboard.js`.
2. Server: add `GET /api/v1/orders/stats?range=today|7d|30d` for staff/manager/admin:
   - `kpis`: revenue (sum of paid orders' `total` in range), orders count in range,
     uncompleted count (all time, same rule as the sidebar), distinct customers with an order in range.
   - `revenueSeries`: daily buckets for the range (7 or 30 points; `today` = 1 point), zero-filled.
   - `statusBreakdown`: orders per status in range with share percentages.
   - `popularDishes`: top 4 items by quantity sold in range (name + quantity).
   - Excludes `cancelled` orders everywhere; revenue counts only `payment.status = "paid"` (for
     dine-in/delivery cash this means marked-paid, matching the admin Payments rule). Money stays
     integer poisha in the API response.
3. Add `orderStatsQuerySchema` (range enum, default `7d`) in `validationSchema/order.schema.js`,
   `getOrderStats` service in `services/order.service.js` (Mongo aggregation), controller
   `getOrderStats` and the route in `routes/order.router.js`.
4. Client: `orderService.getDashboardStats(range, token)` in `services/order.js`, converting poisha
   to display amounts with the existing `poishaToAmount` helper.
5. `DashboardPage`: fetch stats for the selected range (the existing date-range `Select` starts
   working), render real KPI values, the real revenue chart, the real status donut (with the real
   total and a no-data state), and real Popular Dishes. Keep loading / error+retry / empty states,
   remove the "Demo data" label from the widgets that become real, and keep `RECENT_ORDERS`-free
   imports. Refresh the stats when `orders:changed` fires so the dashboard stays current.
6. Add `test/orderStats.test.js` covering the range filter, cancelled exclusion and paid-only
   revenue rule.

## Files
- modify: `src/validationSchema/order.schema.js` (range query schema)
- modify: `src/services/order.service.js` (aggregation for dashboard stats)
- modify: `src/controllers/order.controller.js` (getOrderStats)
- modify: `src/routes/order.router.js` (GET `/stats`)
- create: `test/orderStats.test.js`
- modify: `client/src/services/order.js` (getDashboardStats)
- modify: `client/src/pages/admin/DashboardPage.jsx` (real widgets, range wiring)
- modify: `client/src/data/dashboard.js` (drop dead `RECENT_ORDERS`)

## API and data changes
- `GET /api/v1/orders/stats?range=today|7d|30d` (auth: staff, manager, admin). Response:
  `{ success: true, data: { range, kpis: { revenue, orders, uncompleted, customers },
  revenueSeries: [{ date, label, revenue }], statusBreakdown: [{ status, count, share }],
  popularDishes: [{ name, quantity }] } }`. All money in integer poisha.
- No Mongoose schema changes.

## New dependencies
None.

## How to verify
1. `npm test` (server, includes the new `orderStats` test).
2. `npm run check:pages` in `client/`.
3. With the server on 5001: `curl "/api/v1/orders/stats?range=7d"` with an admin token and compare
   the totals with `GET /api/v1/orders`.
4. In the browser as admin: `/admin/dashboard` shows the 2 real orders, real KPI numbers, chart and
   donut; change the range to Today / 30 Days and check the cards change; changing an order status
   on `/admin/orders` updates the sidebar badge and the dashboard counts.

## Open questions
1. Low Stock Alerts: keep the demo card (current design) or hide it until inventory exists?
2. Does "and one more" from your previous message mean something already covered here (the sidebar
   uncompleted badge), or a different sidebar change? Please name it.
3. OK to commit the three already-modified files (`DashboardPage`, `AdminSidebar`, `OrdersPage`)
   as "Show real recent orders on the admin dashboard" once the numbers above are confirmed?

## Verification (done)
- `node --test test/orderStats.test.js` → 6/6 pass.
- `npm test` → 51/51 pass.
- `npm run check:pages` in `client/` → 17/17 routes render, including `/admin/dashboard`.
- Live check against the running server: `GET /api/v1/orders/stats?range=7d` with the admin token
  returned `revenue: 2260, orders: 2, uncompleted: 1, customers: 2`, a zero-filled 7-day series with
  `2260` on the last day, a 50/50 preparing/completed split and `Fish Curry` as the top dish — the
  same two orders the Recent Orders table lists.
- Not verified: the rendered dashboard in a browser (no browser driver available here), so pixel
  layout of the new chart labels and the empty states was only render-checked, not eyeballed.
