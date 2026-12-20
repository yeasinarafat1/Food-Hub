# Task 24: Admin Stocks management (Ingredient catalog + Stock collection) and live Dashboard low-stock updates
Status: Done
Date: 2026-12-20

## Request
Use a dedicated database collection for **Ingredients** (name, unit, active) and a separate **Stocks** collection referencing an ingredient, so that when adding stock in the admin panel you select the desired ingredient from the catalog. Provide a dedicated **Stocks** section (`/admin/stocks`) for **admin and manager** to manage ingredients and stock levels, and wire the **Admin Dashboard** (`Low Stock Alerts`) to live stock data with inline stock updates for admin/manager.

## Analysis
Current state:
- `src/models/Ingredient.js` currently mixes ingredient identity (`name`, `unit`, `isActive`) with stock fields (`stockQuantity`, `lowStockThreshold`), and nothing in the app uses it yet besides unit tests in `test/models.test.js`.
- `client/src/pages/admin/DashboardPage.jsx` renders a static `LowStockCard` from `LOW_STOCK_ALERTS` in `client/src/data/dashboard.js`.
- There is no `/admin/stocks` route, sidebar entry, or `/api/v1/ingredients` / `/api/v1/stocks` API yet.

Proposed data model (two clean collections):
1. **`Ingredient` (`src/models/Ingredient.js`, collection `ingredients`):** master catalog of ingredient names.
   - `name` (String, required, unique, trim, 2–80)
   - `unit` (String, trim, default `"pcs"`)
   - `isActive` (Boolean, default `true`)
   - `timestamps: true`
2. **`Stock` (`src/models/Stock.js`, collection `stocks`):** tracks current inventory for an ingredient.
   - `ingredient` (`ObjectId` ref `"Ingredient"`, required, unique — one stock record per ingredient)
   - `quantity` (Number, required, min 0 — supports decimals like `1.5 kg`, rounded to 2 decimals on updates)
   - `lowStockThreshold` (Number, required, min 0)
   - `updatedBy` (`ObjectId` ref `"User"`, default `null`)
   - `timestamps: true`
   - index `{ quantity: 1, lowStockThreshold: 1 }`

Important points:
- **Stock status** is derived on the server:
  - `out`: `quantity === 0`
  - `low`: `quantity > 0 && quantity <= lowStockThreshold`
  - `ok`: `quantity > lowStockThreshold`
- **Role access (enforced on server and client):**
  - `/api/v1/ingredients/*`, `/api/v1/stocks` (list, create, update, adjust, delete), `/admin/stocks` route, and sidebar item are restricted to **manager and admin** (`authorize("manager", "admin")`).
  - `GET /api/v1/stocks/alerts` (read-only low/out-of-stock alerts for active ingredients) allows `staff`, `manager`, and `admin` so the Dashboard loads cleanly for staff; only manager/admin see the **Update** action and **Manage Stocks** link on the dashboard.
- **Selecting an ingredient when adding stock:**
  - The "Add Stock" modal shows a dropdown of active ingredients from the `ingredients` collection that do not already have a stock record.
  - Adding a second stock entry for the same ingredient returns `409 Conflict` (directing the user to update the existing stock instead).
  - Deleting an ingredient that still has a stock record is blocked with `409 Conflict` (same rule as Categories with FoodItems).
- **Quick adjustments:** `PATCH /api/v1/stocks/:id/adjust` supports `add`, `deduct`, and `set`, rejecting deductions below `0` with `400`.
- **UI organization:** `/admin/stocks` uses two tabs (`Stock Levels` and `Ingredients`) so admin/manager can manage the ingredient catalog and stock levels in one place.

Edge cases:
- Duplicate ingredient name → `409 Conflict`.
- Inactive ingredients are hidden from the "Add Stock" selector and excluded from dashboard `Low Stock Alerts`.
- Invalid/unknown ingredient or stock id → `404 Not Found`.
- Negative quantities or NaN → `400 Bad Request`.

Risks:
- Refactoring `Ingredient.js` requires updating the `Ingredient` model test in `test/models.test.js` and adding a `Stock` model test.
- Adding `/admin/stocks` requires updating `client/scripts/render-check.mjs` so SSR verification covers all 19 routes.

## Plan
1. Update `src/models/Ingredient.js` (catalog fields only: `name`, `unit`, `isActive`) and create `src/models/Stock.js` (`ingredient` ref unique, `quantity`, `lowStockThreshold`, `updatedBy`, index). Update `test/models.test.js`.
2. Add `src/validationSchema/ingredient.schema.js` and `src/validationSchema/stock.schema.js`.
3. Add `src/services/ingredient.service.js` (list with search/active/unstocked filter + pagination, create, update, delete blocked if stocked) and `src/services/stock.service.js` (alerts for dashboard, paginated list with search/status filter + summary counts, create referencing an active ingredient, update, adjust `add`/`deduct`/`set`, delete).
4. Add controllers (`ingredient.controller.js`, `stock.controller.js`) and routers (`ingredient.router.js`, `stock.router.js`); mount at `/api/v1/ingredients` and `/api/v1/stocks` in `src/app.js`.
5. Add an idempotent seed script `src/scripts/seedStocks.js` (`npm run seed:stocks`) that seeds starter ingredients and initial stock records.
6. Add server tests `test/stocks.test.js` covering role checks, ingredient CRUD + delete-blocked-when-stocked, stock CRUD + duplicate ingredient 409, add/deduct/set adjustments, status filters, and dashboard alerts.
7. Add client services `client/src/services/ingredient.js` and `client/src/services/stock.js`, plus UI constants in `client/src/data/stocks.js`.
8. Build `client/src/pages/admin/StocksPage.jsx` with two tabs:
   - **Stock Levels:** summary cards (Total, In Stock, Low Stock, Out of Stock), search, status filter chips, responsive table, **Add Stock** modal (ingredient select dropdown + quantity + threshold), **Update Stock** modal (`Add`/`Deduct`/`Set` with live preview), Edit threshold/quantity, and Delete confirm modal.
   - **Ingredients:** search, Add/Edit Ingredient modal (name, unit, active), Activate/Deactivate toggle, and Delete confirm modal (disabled/blocked when stocked).
9. Wire `/admin/stocks` in `client/src/app/router.jsx` (`RequireRole roles={['manager', 'admin']}`) and add **Stocks** under **Restaurant Management** in `client/src/components/layout/AdminSidebar.jsx` (`roles: ['manager', 'admin']`).
10. Update `client/src/pages/admin/DashboardPage.jsx`: fetch real alerts from `GET /api/v1/stocks/alerts`, show **Manage Stocks** link and inline **Update** modal for manager/admin, and remove demo `LOW_STOCK_ALERTS` from `client/src/data/dashboard.js`.
11. Add `/admin/stocks` to `client/scripts/render-check.mjs`, run all server & client checks, update `progress.md`, and commit.

## Files
- modify: `src/models/Ingredient.js` (ingredient catalog schema)
- create: `src/models/Stock.js` (stock schema referencing `Ingredient`)
- create: `src/validationSchema/ingredient.schema.js`, `src/validationSchema/stock.schema.js`
- create: `src/services/ingredient.service.js`, `src/services/stock.service.js`
- create: `src/controllers/ingredient.controller.js`, `src/controllers/stock.controller.js`
- create: `src/routes/ingredient.router.js`, `src/routes/stock.router.js`
- create: `src/scripts/seedStocks.js`
- create: `test/stocks.test.js`
- create: `client/src/services/ingredient.js`, `client/src/services/stock.js`
- create: `client/src/data/stocks.js`
- create: `client/src/pages/admin/StocksPage.jsx`
- modify: `src/app.js` (mount `/api/v1/ingredients` and `/api/v1/stocks`)
- modify: `package.json` (add `seed:stocks` script)
- modify: `test/models.test.js` (update Ingredient test + add Stock test)
- modify: `client/src/app/router.jsx` (add `/admin/stocks` route for manager/admin)
- modify: `client/src/components/layout/AdminSidebar.jsx` (add Stocks nav item for manager/admin)
- modify: `client/src/pages/admin/DashboardPage.jsx` (live Low Stock Alerts + inline update modal)
- modify: `client/src/data/dashboard.js` (remove demo `LOW_STOCK_ALERTS`)
- modify: `client/scripts/render-check.mjs` (include `/admin/stocks`)
- modify: `progress.md`

## API and data changes
All responses use `{ success, data }` / `{ success: false, message }`.

Ingredients (`/api/v1/ingredients`, `manager` & `admin`):
- `GET /api/v1/ingredients?page=1&limit=20&search=&isActive=&unstocked=true`
  → `{ ingredients: [{ id, name, unit, isActive, hasStock, createdAt }], pagination }`
- `POST /api/v1/ingredients` body `{ name, unit?, isActive? }` → 201 `{ ingredient }`
- `PATCH /api/v1/ingredients/:id` body `{ name?, unit?, isActive? }` (≥ 1) → `{ ingredient }`
- `DELETE /api/v1/ingredients/:id` → `{ id }` (409 if a stock record references it)

Stocks (`/api/v1/stocks`):
- `GET /api/v1/stocks/alerts` (`staff`, `manager`, `admin`)
  → `{ items: [{ id, ingredient: { id, name, unit }, quantity, lowStockThreshold, status }], counts: { low, out, total } }`
- `GET /api/v1/stocks?page=1&limit=10&status=low|out|ok&search=` (`manager`, `admin`)
  → `{ items: [{ id, ingredient: { id, name, unit, isActive }, quantity, lowStockThreshold, status, updatedBy, updatedAt }], summary: { total, inStock, lowStock, outOfStock }, pagination }`
- `POST /api/v1/stocks` (`manager`, `admin`)
  body `{ ingredientId, quantity, lowStockThreshold }` → 201 `{ item }` (409 if already stocked)
- `PATCH /api/v1/stocks/:id` (`manager`, `admin`)
  body `{ quantity?, lowStockThreshold? }` (≥ 1) → `{ item }`
- `PATCH /api/v1/stocks/:id/adjust` (`manager`, `admin`)
  body `{ mode: "add" | "deduct" | "set", quantity }` → `{ item }`
- `DELETE /api/v1/stocks/:id` (`manager`, `admin`) → `{ id }`

## New dependencies
None.

## How to verify
- Server (repo root): `npm test` — all existing tests, updated `models.test.js`, and new `test/stocks.test.js` pass.
- Client (`client/`): `npm run lint`, `npm run build`, `npm run check:pages` (all 19 routes render without warnings).
- Manual, with `npm run dev` in both folders:
  - Optionally run `npm run seed:stocks`.
  - As admin/manager: open `/admin/stocks`, add an ingredient on the **Ingredients** tab, switch to **Stock Levels**, click **Add Stock** and pick that ingredient from the dropdown, then test **Update Stock** (`add`/`deduct`/`set`), edit, and delete.
  - Open `/admin/dashboard`: verify **Low Stock Alerts** shows real low/out items, update stock from the dashboard modal, and confirm the list refreshes.
  - As staff: sidebar hides Stocks, `/admin/stocks` shows Access denied, `/admin/dashboard` shows Low Stock Alerts read-only, and `/api/v1/ingredients` + `/api/v1/stocks` return 403.

## Open questions
None (if you want any extra fields on `Ingredient`—such as category or supplier—let me know before approving).
