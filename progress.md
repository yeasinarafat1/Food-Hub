# Progress
Last updated: 2026-12-16

## Current state
- Express 5 server at the repo root boots on 5001 against local MongoDB: `GET /`, `POST /auth/register`, `POST /auth/login`; `npm test` passes 14/14.
- All Mongoose models exist in `src/models/`: User (with role/isActive), Category, FoodItem, Table, Reservation, Order, Expense, RestaurantSetting, Ingredient. Schema validation is covered by offline tests in `test/models.test.js`.
- React client in `client/` (Vite 8, React 19, Tailwind v4, React Router 7) with the full `design.md` token set and a shared component library.
- All ten admin screens are built on the admin shell: dashboard, orders, food menu, categories, tables & reservations, customers, staff, payments & expenses, reports & analytics, settings. Filters, grid/list toggle, drawers, modals and status cycling work on local demo state only.
- Admin tables share one card shell (`TableCard`) and are responsive: below 768px each row becomes a stacked label/value card, and Orders/Customers hide secondary columns between 768px and 1279px so the action column is always visible.
- Customer storefront is built: `/` home, `/menu` menu + cart + checkout, `/my-orders` tracking, past orders and reservations. `/signin` and `/signup` use the auth shell; the catch-all is a full-page 404.
- The cart is client state only (`hooks/CartProvider.jsx` + `hooks/useCart.js`), shared by the navbar badge, home quick-add, menu checkout and order reorder; a reload resets it to the mockup's two demo lines.
- The design-system showcase is saved as reference at `client/design/DesignSystemPage.jsx` and is not routed or built.
- `.env` (gitignored) and `.env.example` document `PORT`, `MONGO_URI`, `NODE_ENV`.

## In progress
None.

## Next
- Order and reservation APIs (availability check, auto-assign table, totals, status transitions) following `plan.md`.
- Client API services layer and a Vite dev proxy once the auth shape is agreed.
- Server routes are under `/auth` only; `AGENTS.md` asks for `/api/v1` — needs a decision and its own task.
- Replace the Vite default `client/README.md` with real project notes.
- Real dish photos and staff avatars (the mockups use external placeholder URLs; the UI currently uses category icons and initials).

## Tasks
| # | Title | Status | Date |
|---|-------|--------|------|
| 1 | Clone server repo, run Express baseline, scaffold Vite React app in `client/` | Done | 2026-12-16 |
| 2 | Record the real project structure in `AGENTS.md` | Done | 2026-12-16 |
| 3 | UI foundation: tokens, shared components, layouts, full routing | Done | 2026-12-16 |
| 4 | Admin screens UI (nine screens) | Done | 2026-12-16 |
| 5 | Customer storefront, auth screens, 404 | Done | 2026-12-16 |
| 6 | Fix responsive tables and unify table UI across admin screens | Done | 2026-12-16 |
| 7 | Create backend Mongoose models for the restaurant domain | Done | 2026-12-16 |

## Decisions
- Server repo lives at the workspace root; React lives in `client/` per `AGENTS.md`.
- No application code before an approved task file.
- All styling comes from tokens in `client/src/index.css`; bare Tailwind `rounded` is 4px, so controls use the `rounded-base` utility (10px).
- Icons are Material Symbols Outlined, loaded as a font; every icon is decorative and the control carries the label.
- Primitives live in `components/ui` with variant props; screens in `pages/`; demo content in `data/`; only `app/router.jsx` defines routes.
- `/` is the customer home. The design system reference is kept in `client/design/`, unrouted.
- Demo actions (add/edit/delete/status change/exports) change local state only and confirm through a toast; nothing is persisted.
- Dialogs and drawers close on Escape, trap Tab and return focus to the trigger.
- Demo dish photos are category icon tiles and staff photos are initials avatars, because the mockup images are external placeholders that are not part of the repo. Task 5 kept that choice instead of loading remote photos.
- Admin demo identity stays "Daniel Mercer / Admin" as in the mockups.
- Storefront cart is client-only React state; the server owns real prices, tax and totals once ordering is wired (poisha integers, per `AGENTS.md`).
- Menu category and dish deep links use `?category=` / `?dish=` so nav, footer and home cards can drive the menu page.
- Tables are built from `TableCard` + `Table`: the card owns the border, surface and header/toolbar row; `Table` only scrolls horizontally. Rows are clickable only when they have a real `onClick` (Orders and Customers); other tables have plain rows.
- Responsive tables stack rows as label/value cards below `md`; `md:max-xl:hidden` removes secondary columns only in the 768–1279px band.
- Money values are integers in poisha; rates are stored in basis points (`taxBps`, `serviceChargeBps`).
- Order types are `dine-in` and `delivery` only (no takeaway); dine-in orders reference a reservation. Reservations are auto-assigned to the smallest free table for 60 min + 15 min buffer; delivery fee defaults to 0 and is switchable in `RestaurantSetting`.

## Known issues
- All admin table screens were re-verified in headless Chrome at 320/390/640/768/900/1024/1279/1280 on 2026-12-16 (no page overflow, no table scroll except intentionally hidden columns); non-table admin screens were only re-checked for page overflow at 390 and 1024.
- Mobile customer nav does not close on Escape (the toggle button and link clicks do close it).
- Visual review of screenshots was not done through the vision model (call returned HTTP 403); verification used DOM measurements, and task 6 screenshots are in `shots/inv-*.png`.
- The auth forms validate and then show a demo toast; no API calls anywhere in the client yet.
- List footers show demo row counts; there is no pagination UI until real data exists.
- Auth service does not yet check `User.isActive` or enforce `User.role`; those guards arrive with the auth/authorization task.
- Client demo still shows Takeaway; remove it when the storefront is wired to the API.
- Demo money strings use `lib/format.js`; the real rule (poisha integers, server-calculated totals) arrives with the data layer.
- Headings use the Inter type scale; the mockups' Fraunces editorial serif is not part of the token set.
- Google Fonts and Material Symbols load from the network; they need self-hosting before production.
- `.env` is local only; there is no `.env` in the repo history.

## Run
```powershell
# server (workspace root)
npm install
npm test              # node --test
npm run dev           # http://localhost:5001

# client
cd client
npm install
npm run dev           # http://localhost:5173
npm run build
npm run lint
npm run check:pages   # SSR-renders 16 routes, fails on warnings
```
Env variable names: `PORT`, `MONGO_URI`, `NODE_ENV`. Local MongoDB: `mongodb://127.0.0.1:27017/foodhub`.
