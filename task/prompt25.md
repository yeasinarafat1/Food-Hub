# Task 25: Switch application currency from USD ($) to BDT (৳)
Status: Done
Date: 2026-12-20

## Request
Change the currency across the entire application from USD (`$`) to BDT (`৳`).

## Analysis
Current state:
- The Express backend already stores all money values as integers in **poisha** (1 BDT = 100 poisha), so no database schema or API wire-format changes are required.
- All currency formatting in the React client flows through `client/src/lib/format.js` (`formatMoney`, `formatMoneyWhole`, `formatMoneyCompact`, `formatPoisha`), which currently prefixes values with `$`.
- A few UI labels, hints, error messages, aria-labels, and comments still hardcode `$` or "dollars":
  - `client/src/lib/format.js` (`$` prefix and comment)
  - `client/src/pages/admin/FoodMenuPage.jsx` (`Price ($)`, `Discount ($)`, modal description)
  - `client/src/pages/admin/PaymentsPage.jsx` (`Amount ($)`, validation message)
  - `client/src/pages/admin/ReportsPage.jsx` (`$6.4k`, `$27.8k` in chart aria-labels)
  - `client/src/data/menu.js` (`+$4.00` hint on the Large portion option)
  - `client/src/components/layout/CustomerLayout.jsx` (`Orders Over $35` top bar promo text)
  - `client/src/services/menu.js` (comment referencing dollars)
- `src/validationSchema/expense.schema.js` caps a single expense at `10_000_000` poisha (100,000), which is small for monthly payroll or equipment in BDT. Raising it to `100_000_000` poisha (৳1,000,000) avoids false validation blocks in BDT.

Important points:
- Switching the formatter in `client/src/lib/format.js` automatically updates every screen using `formatMoney`, `formatMoneyWhole`, `formatMoneyCompact`, and `formatPoisha`: Dashboard KPIs and chart, Orders & printable receipt, Food Menu, Customers, Payments & Expenses, Reports, Customer Home, Customer Menu & Cart/Checkout, and Customer My Orders.
- Existing numeric amounts in MongoDB are untouched (poisha remains poisha).

Risks:
- None; all changes are display formatting, labels, and an optional expense ceiling bump.

## Plan
1. Update `client/src/lib/format.js` to format money with `৳` (`formatMoney`, `formatMoneyWhole`, `formatMoneyCompact`) and update comments to reference BDT/taka.
2. Replace hardcoded `$` / "dollars" labels and hints in:
   - `client/src/pages/admin/FoodMenuPage.jsx` (`Price (৳)`, `Discount (৳)`, modal description)
   - `client/src/pages/admin/PaymentsPage.jsx` (`Amount (৳)`, validation error, input `max="1000000"`)
   - `client/src/pages/admin/ReportsPage.jsx` (`৳6.4k`, `৳27.8k` aria-labels)
   - `client/src/data/menu.js` (`+৳4.00` hint)
   - `client/src/components/layout/CustomerLayout.jsx` (replace `$35` with BDT wording)
   - `client/src/services/menu.js` (comment)
3. Raise `MAX_EXPENSE_AMOUNT` in `src/validationSchema/expense.schema.js` from `10_000_000` to `100_000_000` poisha (৳1,000,000) and update the corresponding boundary test in `test/expenses.test.js`.
4. Run `npm test`, `client/` `npm run lint`, `npm run build`, and `npm run check:pages`.
5. Update `progress.md` and commit.

## Files
- modify: `client/src/lib/format.js` (switch `$` to `৳`)
- modify: `client/src/pages/admin/FoodMenuPage.jsx` (labels and description)
- modify: `client/src/pages/admin/PaymentsPage.jsx` (label, error message, max)
- modify: `client/src/pages/admin/ReportsPage.jsx` (chart aria-labels)
- modify: `client/src/data/menu.js` (portion hint)
- modify: `client/src/components/layout/CustomerLayout.jsx` (top bar promo text)
- modify: `client/src/services/menu.js` (comment)
- modify: `src/validationSchema/expense.schema.js` (raise BDT expense cap to ৳1,000,000)
- modify: `test/expenses.test.js` (adjust huge-amount test value to exceed new cap)
- modify: `progress.md`

## API and data changes
- No schema or API response shape changes (server already uses integer poisha).
- `POST/PATCH /api/v1/expenses` max amount raised from `10_000_000` to `100_000_000` poisha (৳1,000,000).

## New dependencies
None.

## How to verify
- Server (repo root): `npm test` — all 66 tests pass.
- Client (`client/`): `npm run lint`, `npm run build`, `npm run check:pages` (all 19 routes render cleanly).
- Search `client/src/` to confirm no stray `$` currency literals remain.

## Open questions
1. **Symbol:** Use `৳` (e.g., `৳1,250.00`, recommended) or `BDT ` (e.g., `BDT 1,250.00`)?
2. **Existing numbers:** Keep numeric values as-is (just switch currency to `৳`), or also rescale seeded menu prices and portion/extra add-ons (`seedMenu.js`, `orderPricing.js`) to typical BDT prices?
