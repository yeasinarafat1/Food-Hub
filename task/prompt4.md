# Task 4: Admin screens UI

Status: Done
Date: 2026-12-16

## Request

Build the nine remaining admin screens from `design/` on top of the task 3 shell, as real components with static demo content. No data wiring.

## Analysis

Depends on task 3 (tokens, primitives, `AdminLayout`, router with stubs). Each screen replaces a `ScreenPlaceholder` route target.

Screen inventory from the mockups:

- **Orders** — status filter chips (all/pending/preparing/ready/completed), order-type filter, interactive table, order details panel, receipt modal.
- **Food Menu** — category filter, grid/list view toggle, food cards, add/edit modal, delete confirmation.
- **Categories** — category list/cards, add category modal.
- **Tables & Reservations** — dining floor plan with status-coloured table cards, upcoming reservations list, add table modal, new reservation modal.
- **Customers** — search, customer table, customer profile panel.
- **Staff** — search, staff table, add staff modal.
- **Payments & Expenses** — summary cards, transactions table, expense records, add expense modal.
- **Reports & Analytics** — date range control, daily revenue bar chart, monthly trend line chart, best-selling items, category performance.
- **Settings** — restaurant profile, tax & service charge, order/notification preferences, settings search.

Shared needs that task 3 does not cover yet: a side panel/drawer for details, filter chips, a grid/list view toggle, two chart components (bar and line, accessible SVG), form section headers, and table status cards. These are added to `components/ui/` once and reused.

Risks: the pages are dense (350–600 lines of mockup each) and easy to over-build. Keep interactive elements that only need local state (filters, toggles, modals, tabs) and leave every submit as a no-op with disabled/label note — no fake persistence.

## Plan

1. Add the missing shared pieces: `Drawer`/`Panel`, `FilterChips`, `ViewToggle`, `BarChart`, `LineChart`, `FormSection`, `TableStatusCard`.
2. Build the nine screens in this order: Orders, Food Menu, Categories, Tables & Reservations, Customers, Staff, Payments & Expenses, Reports & Analytics, Settings.
3. Replace `ScreenPlaceholder` routes with the real pages.
4. Verify every admin nav item renders its screen, modals open/close with Escape and focus return, filters change the visible demo rows.
5. Record result in this file and `progress.md`.

## Files

- create: `client/src/pages/admin/{OrdersPage,FoodMenuPage,CategoriesPage,TablesPage,CustomersPage,StaffPage,PaymentsPage,ReportsPage,SettingsPage}.jsx`
- create: `client/src/data/{orders,foodMenu,categories,tables,customers,staff,payments,reports,settings}.js`
- create: `client/src/components/ui/{Drawer,Charts,FilterChips,ViewToggle,FormSection,TableStatusCard,Toast}.jsx`
- create: `client/src/lib/{format,focusTrap}.js`, `client/src/hooks/useToast.js`
- modify: `client/src/app/router.jsx` (real pages), `client/scripts/render-check.mjs` (13 routes)
- modify: `client/src/components/ui/{Modal,Drawer,IconButton}.jsx` (focus trap, `monoTitle`, danger icon variant)
- move: `client/src/pages/DesignSystemPage.jsx` → `client/design/DesignSystemPage.jsx` (reference only)
- keep: `client/src/pages/ScreenPlaceholder.jsx` (still used by the four task-5 routes)

## API and data changes

None.

## New dependencies

None.

## How to verify

```powershell
cd client
npm run lint
npm run build
npm run check:pages   # SSR-renders all 13 routes
npm run dev           # walk all ten /admin routes, open every modal
```

## Open questions

1. **Resolved:** the Add/Edit forms stay visual-only. Inputs keep native `required`/`min`, there is no schema validation, and nothing is submitted.
2. **Resolved:** Settings stays three stacked sections like the mockup.

## Result

- Shared pieces: `Drawer` (order and customer slide-overs), `FilterChips`, `ViewToggle`, `BarChart` + `LineChart` (accessible inline SVG), `FormSection`, `TableStatusCard`. `Modal` and `Drawer` now trap Tab and return focus to the trigger; `Drawer` takes `monoTitle` for order IDs.
- Added beyond the plan: `Toast` + `hooks/useToast.js` so demo actions give feedback, plus `lib/format.js` (money strings) and `lib/focusTrap.js`.
- Screens, all with one data file each:
  - **Orders** — status chips with live counts, order-type filter, search, order drawer with items and payment summary, status update, printable receipt modal.
  - **Food Menu** — category rail with counts, search, grid/list toggle, add/edit modal, delete confirmation.
  - **Categories** — category table with item counts, active/hidden toggle, add-category modal.
  - **Tables & Reservations** — clickable floor plan that cycles Available → Occupied → Reserved, reservations list, add-table and new-reservation modals.
  - **Customers** — search, customer table, profile drawer with spend totals and order history.
  - **Staff** — team cards with role and active status, activate/deactivate, add-staff modal.
  - **Payments & Expenses** — revenue/expense summary, payment-method split bar, transactions table, expense list, add-expense modal.
  - **Reports & Analytics** — daily bar chart, monthly line chart, best sellers, category performance, export buttons with demo toasts, date-range control.
  - **Settings** — profile, tax and service charge, preference switches, save with demo toast.
- Routing: all ten `/admin` routes render real pages; `/` redirects to `/admin/dashboard`.
- The design-system page moved to `client/design/DesignSystemPage.jsx` as a reference file (not routed, not built) and `/` no longer renders it, per the request.
- `ScreenPlaceholder` was kept, not deleted, because `/menu`, `/my-orders`, `/signin` and `/signup` still use it until task 5.
- The mockup dish and staff photos point at external Google-hosted placeholders, so dish cards use category icon tiles and staff use initials avatars. Demo forms add/edit/toggle local state only; a reload resets everything. List footers show demo row counts and there are no pagination controls until real data exists.
- `scripts/render-check.mjs` now covers 13 routes and fails on React warnings as well as missing text.
- Verified: `npm run lint` clean, `npm run build` ok (38.3 kB CSS), `npm run check:pages` 13/13 routes, dev server returns 200 on `/`, all ten admin routes, `/menu`, `/signin` and an unknown path, and the moved design page still transforms through Vite.
- Not verified in a real browser; the visual pass is yours.
