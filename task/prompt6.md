# Task 6: Fix responsive tables and unify table UI across admin screens
Status: Done
Date: 2026-12-16

## Request
Investigate the client UI for responsive table inconsistencies and general
user-friendliness problems, then plan a fix.

## Analysis

Measured in headless Chrome against the Vite dev server on 2026-12-16.

### What is broken

1. **Every admin table overflows on phones, and the actions are off-screen.**
   At 390px wide each table is much wider than its container and only scrolls
   horizontally with no visual cue:
   - Orders: table 904px in a 324px wrapper. `View` button starts at x=831.
   - Customers: table 1046px in 324px. `View Profile` starts at x=926.
   - Categories: table 594px in 358px. `Hide / Activate` starts at x=522.
   - Dashboard Recent Orders: table 691px in 316px.
   - Payments: table 400px in 324px.
   The user sees only the first two columns and has to guess that the row
   scrolls sideways to reach the status badge and the action button.

2. **Two tables scroll horizontally on desktop too.**
   - Customers at 1280px: 1046px table inside a 934px card; the `Actions`
     column (the only way to open a profile) is clipped.
   - Dashboard Recent Orders at 1280px: 691px table inside a 602px card;
     `Placed` is clipped.

3. **Dashboard page breaks horizontally at 1024px.**
   `document.documentElement.scrollWidth` is 1054 vs viewport 1024. The
   `lg:grid-cols-3` Order Status card is 227px wide, but its inner
   `flex` row (112px donut + 20px gap + legend list) has a larger
   min-content width and pushes the page 30px sideways.

4. **Visual inconsistency between table screens.**
   - `Table.jsx` renders a transparent wrapper with its own border and radius.
     On Orders, Customers and Payments it sits inside a `Card` that already
     has a border, background and shadow, so the screen shows a box inside a
     box. On Categories the table is placed directly in `<main>` with no
     card at all, so rows show the grey page background instead of white.
   - The mockups use one white card container per table
     (`bg-surface-container-lowest border border-outline rounded-md shadow-sm`)
     and a `border-b border-outline` on the header row. `THead` has no bottom
     border, and adds `uppercase tracking-wide` on top of the `label-md` token.
   - Cell wrapping rules differ per page: some cells have `whitespace-nowrap`,
     others wrap, so row heights change unpredictably between 640px and 768px.
   - Categories prints `{count} items` in every `Menu Items` cell although the
     column header already says `Menu Items`.

5. **Misleading row interaction.**
   `Tr interactive` (hover background + `cursor-pointer`) is used on all five
   tables, but only Orders and Customers rows contain a working control;
   Categories, Payments and Dashboard rows do nothing when clicked. Even on
   Orders and Customers the row itself has no click handler — only the small
   button opens the drawer/profile.

6. **Small touch targets.**
   Filter chips are 32px tall and row action buttons are 36px tall, below the
   44px touch target guideline. No table has a caption/summary for assistive
   tech, and no pagination/footer pattern is shared across screens.

### Not broken
- No horizontal page overflow on the customer storefront, menu, orders, auth
  or 404 routes at 390, 768 or 1024 (only a decorative hero glyph extends past
  its clipped parent, which does not create scroll).
- No console errors on any admin table page.

## Plan
1. Rework `client/src/components/ui/Table.jsx`:
   - Default `Table` becomes the white card surface from the mockup
     (`min-w-0 overflow-hidden rounded-md border border-outline
     bg-surface-container-lowest shadow-card`) with an inner
     `overflow-x-auto` region, so it never nests a second border inside a
     `Card`.
   - Add `border-b border-outline` to the header row and align the header with
     the `label-md` token (drop the uppercase/tracking override).
   - Add a mobile stacked-row layout below `md`: `THead` hidden, each `Tr`
     becomes a card, each `Td` renders an optional `label` prop as a small
     label/value pair. Desktop keeps the normal table.
   - Make `Tr interactive` only apply hover/pointer when the row actually has
     an `onClick`; add keyboard support (`tabIndex`, Enter/Space) when it does.
2. Update the five table screens to pass a `label` for every `Td`, and fix
   column widths/fit:
   - `OrdersPage`: stacked rows on mobile with `View` prominent; tool row and
     table in one card.
   - `CustomersPage`: stacked rows on mobile; allow email to truncate/break so
     the table fits at 1280 without scroll; `View Profile` reachable on mobile.
   - `CategoriesPage`: wrap the table in the same card shell with a header row
     (title + count), show a plain number in `Menu Items`.
   - `PaymentsPage`: mobile labels, same card treatment.
   - `DashboardPage` RecentOrdersCard: mobile labels; remove the 1280px
     overflow (truncate customer or drop the lowest-value column below `xl`).
3. Fix the Order Status card at 1024px: add `min-w-0` and stack the donut and
   legend until `xl` so the dashboard never scrolls sideways.
4. Unify table toolbars/footers: search + count inside the same card for
   Orders and Customers, matching the mockup; consistent `p-4 sm:p-5` card
   padding across table screens.
5. Raise touch targets: filter chips to min 40px height (44px below `sm`),
   row action buttons to min 40px height on mobile.
6. Verify at 390, 640, 768, 1024 and 1280:
   - `document.documentElement.scrollWidth === innerWidth` on every route.
   - No table scrolls horizontally on desktop (≥1024) or on mobile once
     stacked.
   - `View`, `View Profile` and `Hide/Activate` are visible without sideways
     scrolling; drawers, status cycling and profile open correctly.
   - `npm run lint`, `npm run build`, `npm run check:pages` pass.

## Files
- modify: client/src/components/ui/Table.jsx (card surface, mobile stacked rows, header border, interactive semantics)
- modify: client/src/pages/admin/OrdersPage.jsx (cell labels, card/toolbar layout, mobile action)
- modify: client/src/pages/admin/CustomersPage.jsx (cell labels, fit at 1280, mobile action)
- modify: client/src/pages/admin/CategoriesPage.jsx (card shell, label, plain count, mobile labels)
- modify: client/src/pages/admin/PaymentsPage.jsx (cell labels, card treatment)
- modify: client/src/pages/admin/DashboardPage.jsx (Recent Orders fit/labels, Order Status overflow)
- modify: client/src/components/ui/FilterChips.jsx (touch target height)
- modify: progress.md (record task)

## API and data changes
None.

## New dependencies
None.

## How to verify
```bash
cd client
npm run lint
npm run build
npm run check:pages
```
Then in headless Chrome at 390, 640, 768, 1024 and 1280 on
`/admin/dashboard`, `/admin/orders`, `/admin/categories`,
`/admin/customers`, `/admin/payments`:
- `document.documentElement.scrollWidth <= window.innerWidth`
- each table's scroll wrapper has `scrollWidth <= clientWidth` (no hidden
  columns)
- open the Orders drawer, the Customers profile and toggle a category; check
  there are no console errors.

## Open questions
1. On phones (< 768px), should each table row become a stacked card
   (recommended, keeps every field visible and the action reachable), or stay
   a scrollable table with a sticky first and action column?
2. Should clicking anywhere on an Orders/Customers row open the drawer/profile
   (plus Enter key), or keep only the explicit button? (Today the row only
   shows a pointer cursor but does nothing.)
3. Categories: confirm wrapping the table in a white card with a `Menu
   Categories` header and count, like the other list screens.
4. Dashboard Recent Orders at 1280: drop `Placed`, or keep all columns and
   truncate the customer name to fit?

## Decisions taken at implementation (defaults from the questions above)
1. Stacked label/value cards below `md`; Orders/Customers hide secondary
   columns only in the `md`–`xl` band.
2. Orders and Customers rows open their drawer/profile on click and with
   Enter/Space; the explicit button stays. Rows on other tables have no
   pointer cursor or hover tint.
3. Categories uses the same white `TableCard` as the other table screens, with
   no extra heading (the page header already names the screen).
4. Dashboard keeps all seven columns at 1280; compact cell padding and the
   full-bleed table let it fit the card without scrolling.
