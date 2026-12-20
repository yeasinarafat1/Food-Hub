# Progress
Last updated: 2026-12-20

## Current state
- Express 5 server at the repo root boots on 5001 against local MongoDB: `GET /` plus `/api/v1/auth/*` (register, login, refresh, logout, me), admin-only `/api/v1/users` (list + role/status update), `/api/v1/categories` (public active list, staff manage list, manager/admin create/update/delete), `/api/v1/food-items` (public available list, staff manage list, manager/admin create/update/delete with Multer image upload), `/api/v1/tables` (staff floor plan list, manager/admin create, staff+ status), `/api/v1/reservations` (public availability + guest/customer booking with atomic table lock, `/mine`, staff list, status transitions), `/api/v1/orders` (public quote + fake payment order placement, `/mine`, staff list, status transitions, mark cash paid, reservation-cancel linked orders), `/api/v1/customers` (staff+ registered customer list and profile), `/api/v1/payments` (`/summary`, `/transactions`, `/records` manager/admin; `/mine` authenticated; `/sslcommerz/init|success|fail|cancel|ipn`), `/api/v1/expenses` (CRUD), and `/api/v1/ingredients` (catalog CRUD, manager/admin) + `/api/v1/stocks` (stock CRUD + add/deduct/set adjust for manager/admin, `/alerts` for staff+); uploaded images live in `uploads/food/` (gitignored) and are served at `/uploads`; `npm test` passes 69/69.
- First admin is seeded from `.env` with `npm run seed:admin` (`src/scripts/seedAdmin.js`), idempotent and revoking old sessions. Client route guards protect `/admin/*` (staff roles), `/admin/users` (admin only) and `/my-orders` (signed in); admin shell shows the signed-in name, role and Sign out.
- Auth uses bcrypt (12 rounds), a 15-minute access JWT kept in memory, and an opaque refresh token stored hashed in the `sessions` collection behind an httpOnly `fh_refresh` cookie that rotates on every refresh and is revoked on logout. Register/login are rate limited; `authenticate`/`authorize` middleware exist.
- All Mongoose models exist in `src/models/`: User (with role/isActive), Category, FoodItem, Table, Reservation, Order, Expense, RestaurantSetting, Ingredient (catalog), Stock (references Ingredient), Payment (`payments` collection). Schema validation is covered by offline tests in `test/models.test.js`.
- React client in `client/` (Vite 8, React 19, Tailwind v4, React Router 7) with the full `design.md` token set and a shared component library.
- All ten admin screens are built on the admin shell: dashboard, orders, food menu, categories, tables & reservations, customers, staff, payments & expenses, reports & analytics, settings. The dashboard, orders, menu, categories, tables, customers, payments & expenses and users screens use the real API; staff, reports and settings still work on local demo state.
- Admin tables share one card shell (`TableCard`) and are responsive: below 768px each row becomes a stacked label/value card, and Orders/Customers hide secondary columns between 768px and 1279px so the action column is always visible.
- Customer storefront is built: `/` home, `/menu` menu + cart + checkout, `/my-orders` (sign-in only: order tracking and past orders), `/reservations` (public: booking form + availability check + My Reservations list for signed-in users). `/signin` and `/signup` use the auth shell; the catch-all is a full-page 404.
- The cart is client state only (`hooks/CartProvider.jsx` + `hooks/useCart.js`), shared by the navbar badge, home quick-add, menu checkout and order reorder; a reload resets it to the mockup's two demo lines.
- Auth is wired in the client: `services/api.js`, `services/auth.js`, `hooks/AuthProvider.jsx` + `useAuth`, real Sign In/Sign Up forms (inline errors, loading, role-based redirect), session restore on reload via the refresh cookie, and Sign in / name + Sign out in the customer navbar. Vite proxies `/api` to the server on 5001.
- Admin **User Management** (`/admin/users`) is live against the API: role filter chips, search, pagination, inline role select, Activate/Deactivate with confirm modal, own-row controls disabled, responsive stacked rows; only visible to admins.
- Admin **Categories** (`/admin/categories`) is live against the API: search + pagination, Add Category modal (name, description, icon select, active, duplicate-name error), Hide/Activate toggle, Delete for empty categories only, read-only for staff, responsive stacked rows.
- Admin **Food Menu** (`/admin/menu`) and customer **Menu** (`/menu`) are live against the API: category filter (ids for admin, names for storefront in URL), search, grid/list, add/edit modal with image upload + preview + remove, delete confirm, read-only for staff, dollar↔poisha conversion in `services/menu.js`; storefront cart keeps dish snapshots and renders uploaded photos. `npm run seed:menu` seeds 5 categories and 8 dishes (idempotent).
- **Tables & Reservations** are live against the API on both sides: customer form on `/reservations` has a date picker, 30-minute time slots (11:00–22:00), guests 1–12, live availability check (`useReservationAvailability` + `AvailabilityNotice`), disabled submit until free, confirmation with assigned table, and a signed-in My Reservations list; admin `/admin/tables` shows the real floor plan (click to cycle status via API, Add Table for manager/admin) and reservation management (New Reservation modal with the same availability check, search, status chips, pagination, Seat/Complete/Cancel/No-show with confirm modals). `npm run seed:tables` seeds T-01..T-08.
- **Admin Customers** (`/admin/customers`) is live against `GET /api/v1/customers` (staff/manager/admin): registered `role: "customer"` accounts with non-cancelled order count and paid spending, sorted by spending, searchable by name/email/phone, paginated; the profile drawer fetches `GET /api/v1/customers/:id` for contact info, stats, Inactive badge and the 10 most recent non-cancelled orders.
- **Orders & fake payments** are live end to end: `/menu` checkout uses Dine-In (signed-in customer picks a confirmed/seated reservation) or Delivery (address form), server quote totals, card/online/cash payment with fake card fields (`4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` declines with 402), order confirmation panel, and clears the cart; `/my-orders` lists the signed-in customer's real orders with status steps and payment badges; `/admin/orders` lists/filters/searches real orders, opens a drawer with items/options/payment/totals, advances statuses along valid transitions, cancels with fake refund, marks cash paid, and shows a printable receipt. Home page featured dishes load from the API; cart starts empty and customization codes (portion/extras) are re-priced on the server.
- **Admin/staff can order as customers**: the admin sidebar has a "Customer View" group ("Order Food" → `/menu`, "My Orders" → `/my-orders`), and the customer navbar shows an "Admin" link back to `/admin/dashboard` for staff roles. Storefront reservations made while signed in send `forSelf: true`, so staff/manager/admin bookings are linked to their account and appear in My Reservations and the `/menu` dine-in picker; reservations created from `/admin/tables` (no `forSelf`) stay guest bookings (`customer: null`). Dine-in order ownership is enforced for every role (403 if the reservation belongs to another user).
- **Admin Payments & Expenses** (`/admin/payments`, manager/admin only; hidden from staff in the sidebar and blocked with 403 on the server): range selector (`today`, `7d`, `30d`), summary cards (paid revenue matching the dashboard rule, total expenses, net profit, payment method share bar), paginated/filterable/searchable transactions table from real orders, and paginated/filterable/searchable expense records with add/edit modal and delete confirm modal.
- **Admin Stocks & Ingredients** (`/admin/stocks`, manager/admin only; hidden from staff in the sidebar and blocked with 403 on the server): separate `ingredients` catalog collection and `stocks` collection referencing `Ingredient`; two-tab UI (**Stock Levels** with ingredient dropdown selector when adding stock, summary cards, status filters, add/deduct/set quick adjust modal, edit, delete; **Ingredients** catalog CRUD with delete blocked when stocked); **Admin Dashboard** Low Stock Alerts card now loads live data from `GET /api/v1/stocks/alerts` with inline quick stock updates and Manage Stocks link for manager/admin (`npm run seed:stocks` seeds starter items).
- **SSLCommerz Sandbox, Payment collection, Admin Payment Records & User Profile**: `/menu` checkout supports **Online Payment (SSLCommerz)** (redirects to SSLCommerz v4 hosted gateway with server-calculated BDT totals, server-side Order Validation API verification on `success`/`ipn`, `/payment/result` landing page) and **Cash**; all payments are recorded in the `payments` collection (`src/models/Payment.js`) and synced with orders; **Admin Payment Records** (`/admin/payment-records`, manager/admin only) lists/filters/inspects gateway records (`tran_id`, `val_id`, `bank_tran_id`, `cardType`) with Mark Cash Paid; signed-in **User Profile** (`/profile`, linked from the customer navbar) displays account info and **My Payments** (`GET /api/v1/payments/mine`).
- Real photos are stored locally in `client/public/images/` (Unsplash, ~1.8 MB, sources in `CREDITS.md`): home hero, tasting band, 6 category cards, story tiles, reservation panel, auth split-panel background, 3 testimonial avatars, and one photo per seeded dish (used by the home featured grid, `/menu`, the dish dialog and admin Food Menu). `npm run seed:menu` fills a seeded dish's `imageUrl` only when it is empty, so admin uploads are never overwritten.
- The design-system showcase is saved as reference at `client/design/DesignSystemPage.jsx` and is not routed or built.
- `.env` (gitignored) and `.env.example` document `PORT`, `MONGO_URI`, `NODE_ENV`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `REFRESH_TOKEN_DAYS`, `REFRESH_TOKEN_SESSION_DAYS`, `CORS_ORIGIN`.

## In progress
None.

## Next
- Replace demo data in the remaining admin screens (staff, reports, settings) with real API services.
- Pre-ordering food on a reservation and order notifications are not built yet.
- Replace the Vite default `client/README.md` with real project notes.
- Staff portraits on the demo Staff screen (currently initials avatars).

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
| 8 | Secure auth (bcrypt + JWT sessions) and wire register/login in the client | Done | 2026-12-16 |
| 9 | Role-based access, admin identity, admin seed and User Management | Done | 2026-12-16 |
| 10 | Category management (backend API + admin Categories screen) | Done | 2026-12-16 |
| 11 | Food menu with Multer image upload + admin/customer menu from API | Done | 2026-12-17 |
| 12 | Fix optional discount price saving as 0 | Done | 2026-12-17 |
| 13 | Reservations API + customer date/availability booking + admin reservation management | Done | 2026-12-17 |
| 14 | Order system with fake payment processing and checkout/admin wiring | Done | 2026-12-17 |
| 15 | Fix customer order/reservation ownership when access token expires | Done | 2026-12-17 |
| 16 | Attach storefront orders to any signed-in user | Done | 2026-12-17 |
| — | Admin dashboard: real uncompleted order count KPI | Done | 2026-12-17 |
| 17 | Admin dashboard widgets from the orders stats API + live sidebar badge | Done | 2026-12-17 |
| 18 | Admin Customers screen backed by a real customers API | Done | 2026-12-17 |
| 19 | Require sign-in to place an order (no guest orders) | Done | 2026-12-17 |
| 20 | Replace placeholder visuals with local Unsplash photos | Done | 2026-12-17 |
| 21 | Separate the customer Orders and Reservations pages | Done | 2026-12-17 |
| 22 | Let admin/staff accounts order food like customers (storefront links, self-booked reservations, ownership check) | Done | 2026-12-18 |
| 23 | Admin Payments & Expenses backed by real APIs | Done | 2026-12-20 |
| 24 | Admin Stocks management (Ingredient catalog + Stock collection) and live Dashboard low-stock updates | Done | 2026-12-20 |
| 25 | Switch application currency from USD ($) to BDT (৳) | Done | 2026-12-20 |
| 26 | SSLCommerz Sandbox integration, Payment collection, Admin Payment Records page, and User Profile payments | Done | 2026-12-20 |

## Decisions
- Server repo lives at the workspace root; React lives in `client/` per `AGENTS.md`.
- No application code before an approved task file.
- All styling comes from tokens in `client/src/index.css`; bare Tailwind `rounded` is 4px, so controls use the `rounded-base` utility (10px).
- Icons are Material Symbols Outlined, loaded as a font; every icon is decorative and the control carries the label.
- Primitives live in `components/ui` with variant props; screens in `pages/`; demo content in `data/`; only `app/router.jsx` defines routes.
- `/` is the customer home. The design system reference is kept in `client/design/`, unrouted.
- Demo actions (add/edit/delete/status change/exports) change local state only and confirm through a toast; nothing is persisted.
- **Admin dashboard** reads `GET /api/v1/orders/stats?range=today|7d|30d` (staff/manager/admin) and `GET /api/v1/stocks/alerts` (staff/manager/admin): KPIs (revenue, orders, uncompleted, customers), daily paid-revenue series, status shares, top dishes, and live Low Stock Alerts (with inline quick update for manager/admin). Cancelled orders are excluded everywhere and revenue counts only `payment.status = "paid"`. The date-range select drives every order widget.
- The admin sidebar's Orders badge is the live all-time uncompleted count, refreshed on navigation and on the `orders:changed` window event that order mutations fire.
- Dialogs and drawers close on Escape, trap Tab and return focus to the trigger.
- Storefront photos are real Unsplash JPEGs saved locally in `client/public/images/` (resized on Unsplash's CDN, ~1.8 MB total) with sources listed in `client/public/images/CREDITS.md`. `CategoryCard` takes an optional `image` (icon tile fallback), `Avatar` takes an optional `src` (initials fallback). Seeded dishes point `imageUrl` at `/images/dishes/<slug>.jpg`; `removeUploadedFile` only deletes under `/uploads/food/`, so seeded public images are never touched by admin edits. Demo staff rows still use initials.
- Admin shell identity comes from the signed-in user (name, initials, role label) with Sign out; the mock "Daniel Mercer" identity is no longer used.
- Storefront cart is client-only React state; the server owns real prices, tax and totals once ordering is wired (poisha integers, per `AGENTS.md`).
- Menu category and dish deep links use `?category=` / `?dish=` so nav, footer and home cards can drive the menu page.
- Tables are built from `TableCard` + `Table`: the card owns the border, surface and header/toolbar row; `Table` only scrolls horizontally. Rows are clickable only when they have a real `onClick` (Orders and Customers); other tables have plain rows.
- Responsive tables stack rows as label/value cards below `md`; `md:max-xl:hidden` removes secondary columns only in the 768–1279px band.
- Money values are integers in poisha; rates are stored in basis points (`taxBps`, `serviceChargeBps`).
- Order types are `dine-in` and `delivery` only (no takeaway); dine-in orders reference a reservation. Reservations are auto-assigned to the smallest free table for 60 min + 15 min buffer; delivery fee defaults to 0 and is switchable in `RestaurantSetting`.
- Auth routes live under `/api/v1/auth` (old `/auth` removed). Access token (15m) stays in React memory; refresh token is an opaque hashed DB session in an httpOnly cookie, rotated per refresh, with "remember me" 30 days vs 1 day.
- Sign-up uses separate first/last name fields and the server normalizes phone formatting before validating.
- Customer Reservations is its own public page at `/reservations` (`ReservationsPage.jsx`): guest booking is allowed (name/phone form + availability check) and signed-in users also see My Reservations; the navbar "Reservations" item is a real NavLink with an active state, and home/footer/menu links point to `/reservations`. `/my-orders` shows order cards only. There is no legacy `/my-orders#reservations` anchor or redirect.
- Route access: guests -> `/signin` (remembering `state.from`), staff roles (`admin`, `manager`, `staff`) -> `/admin/*`, `admin` only -> `/admin/users`, any signed-in user -> `/my-orders`; wrong role sees an Access denied page. Sign-out goes through `/` then `/signin` so a stale `from` does not leak to the next user.
- First admin comes from env (`ADMIN_*`) via `npm run seed:admin`; re-running updates name/phone/password and revokes sessions. Admins cannot change their own role or status.
- Optional food item discount: blank/whitespace multipart values become `null` (validated without coercing `null` to `0`); omitting `discountPrice` on PATCH keeps the existing discount. Legacy local rows with `discountPrice: 0` were reset to `null`.
- Placing an order requires sign-in (`POST /api/v1/orders` uses `authenticate`, not optional auth): every new order is linked to the signed-in user for any role (`customer`, `staff`, `manager`, `admin`). Guests can still browse, keep a client-side bag and see server quote totals, but the checkout form is replaced by a sign-in prompt on `/menu`. `POST /api/v1/orders/quote` stays public. Guest table reservations are unchanged (still allowed and unlinked from accounts), as are admin-created reservations.
- Session refresh: `AuthProvider` refreshes the access token every 10 minutes and when a tab becomes visible again; `apiRequest` retries a 401 response once after refreshing. Optional-auth route (`POST /reservations`) now returns 401 for an invalid/expired Bearer token instead of silently creating guest data; requests without an Authorization header are still guests. Existing local order `ORD-20261217-8742` was relinked to customer `yachenarafath@gmail.com`.
- Orders: server prices every line from FoodItem in poisha (portion large +400, aioli +150, gluten-free 0); tax 8% + service 5% from RestaurantSetting apply to food subtotal; delivery fee only when `deliveryFeeEnabled`. Fake payments: card `4242...` succeeds, ending `0002` or expired declines 402, online always succeeds, cash pending until staff mark paid; card numbers never stored/logged; cancelling a paid order or its reservation issues a fake refund.
- Customers API (`/api/v1/customers`, staff/manager/admin, read-only): a customer is a `role: "customer"` account. `totalOrders` counts non-cancelled orders; `totalSpent` sums `total` only for non-cancelled orders with `payment.status = "paid"` (same rule as the dashboard), poisha on the wire, converted at `client/src/services/customer.js`. List is sorted by spending desc (tie: newest account, then id) and supports search by first/last/full name, email and phone. Detail returns the 10 newest non-cancelled orders; non-customer or unknown ids return 404; `passwordHash` is never projected.
- Reservations: 60-minute slot + 15-minute cleaning buffer, smallest fitting active table auto-assigned; local MongoDB is standalone so double-booking is blocked by an atomic per-table lock (`bookingLockId`/`bookingLockUntil`, 10s expiry) + `bookingVersion` instead of a transaction. Signed-in customers are always attached to their booking; staff/manager/admin storefront bookings send `forSelf: true` and are attached too, while admin-panel reservations omit it and stay unlinked (guest bookings). `GET /reservations/mine` works for any signed-in user.
- Admin/staff ordering: admin sidebar "Customer View" links to the storefront `/menu` and `/my-orders`; customer navbar shows an "Admin" link back for staff roles. Dine-in order ownership checks apply to every role (403 when the reservation has another `customer`); admin/staff orders remain linked to their account, show in `/my-orders` and `/admin/orders`, and are not added to the admin Customers list (still `role: "customer"` accounts only).
- Food item images: Multer disk storage under `UPLOAD_DIR` (default `uploads/food`) with UUID names, JPEG/PNG/WebP only, max 5 MB; previous file is deleted on replace/remove/delete and failed requests clean up their upload. API money stays integer poisha; the UI converts to dollars at `services/menu.js`.

## Known issues
- All admin table screens were re-verified in headless Chrome at 320/390/640/768/900/1024/1279/1280 on 2026-12-16 (no page overflow, no table scroll except intentionally hidden columns); non-table admin screens were only re-checked for page overflow at 390 and 1024.
- Mobile customer nav does not close on Escape (the toggle button and link clicks do close it).
- Visual review of screenshots was not done through the vision model (`look_at_image` is unavailable for this account: it needs a linked GitHub account / 7-day-old Freepi account or credits). Task 20 photo relevance was chosen from Unsplash's own photo descriptions and verified as loading in the browser (no broken images, no 404s); screenshots are in `shots/home-final-*.png`, `shots/menu-final-1280.png`, `shots/signin-final-1280.png`.
- User Management, Categories, Food Menu, Tables & Reservations, Orders, Customers, Payments & Expenses and the customer Menu/checkout/My Orders/reservation form are backed by the API; the remaining admin screens (staff, reports, settings) still use demo data. Google sign-in and Forgot password are still demo stubs.
- `client/src/data/tables.js`, `client/src/data/reservations.js`, `client/src/data/orders.js` and `client/src/data/customers.js` are now unused demo data (kept until you confirm deleting them).
- Legacy guest orders (`customer: null`) already stored in an older local DB still appear on the Orders screen but are not listed under Customers (new orders always require sign-in).
- `client/src/pages/admin/DashboardPage.jsx` has 2 pre-existing `react-hooks` lint warnings (`setState` in effect); `npm run lint` still exits 0.
- Customer self-cancel of reservations is not implemented; staff/admin manage reservation statuses.
- Remaining demo admin lists still show local demo row counts; API-backed lists have pagination.
- Manual browser verification of Task 22 (admin ordering flow in a live browser) was not run in this session; covered by server tests (`npm test` 56/56), client `check:pages` (18 routes), lint and build.
- Backend role guards are in place for Users, Categories, Food Items, Tables, Reservations and Orders.
- Server money is integer poisha (1 BDT = 100 poisha) and converted to BDT (`৳`) at the client service/format boundary (`lib/format.js`, `services/menu.js`, `services/order.js`, `services/payment.js`, `services/expense.js`).
- Headings use the Inter type scale; the mockups' Fraunces editorial serif is not part of the token set.
- Google Fonts and Material Symbols load from the network; they need self-hosting before production.
- `.env` is local only; there is no `.env` in the repo history.

## Run
```powershell
# server (workspace root)
npm install
npm test              # node --test
npm run dev           # http://localhost:5001
npm run seed:admin    # create/update the first admin from .env
npm run seed:menu     # seed menu categories and dishes
npm run seed:tables   # seed tables T-01..T-08
npm run seed:stocks   # seed starter ingredients and stocks

# client
cd client
npm install
npm run dev           # http://localhost:5173
npm run build
npm run lint
npm run check:pages   # SSR-renders 17 routes, fails on warnings
```
Env variable names: `PORT`, `MONGO_URI`, `NODE_ENV`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `REFRESH_TOKEN_DAYS`, `REFRESH_TOKEN_SESSION_DAYS`, `CORS_ORIGIN`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD`, optional `UPLOAD_DIR`. Local MongoDB: `mongodb://127.0.0.1:27017/foodhub` (tests use `foodhub_auth_test`, `foodhub_users_test`, `foodhub_categories_test`, `foodhub_menu_test`, `foodhub_reservations_test` and `foodhub_orders_test` on the same local MongoDB).
Optional env: `UPLOAD_DIR`, `FAKE_PAYMENT_DELAY_MS`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_LIVE`, `SERVER_PUBLIC_URL`, `CLIENT_URL`.
