# Task 26: SSLCommerz Sandbox integration, Payment collection, Admin Payment Records page, and User Profile payments
Status: Done
Date: 2026-12-20

## Request
1. Integrate **SSLCommerz Sandbox** (`https://sandbox.sslcommerz.com/gwprocess/v4/api.php`) for BDT online payments in the customer checkout flow.
2. Add a dedicated **`payments` database collection** (`Payment` model) and a dedicated **Admin Payment Records** page (`/admin/payment-records`) to maintain and inspect payments.
3. Add a **User Profile** page (`/profile`) that shows the signed-in user's account details and their payment history.

## Analysis
Current state:
- Checkout in `client/src/pages/customer/MenuPage.jsx` uses `src/services/fakePayment.service.js` (fake card / fake online / cash).
- Payment metadata only exists embedded on `Order.payment`; there is no standalone `Payment` collection yet.
- `/admin/payments` currently combines high-level revenue/expense summaries with operating expenses (`Payments & Expenses`), while there is no dedicated payment-records table/page tracking SSLCommerz attempts, `val_id`, `bank_tran_id`, payment channel (`cardType`), or failed/cancelled transactions.
- Clicking the signed-in user's name in `CustomerNavbar.jsx` currently goes to `/my-orders`; there is no `/profile` page yet.
- `src/app.js` only parses JSON; SSLCommerz POST callbacks send `application/x-www-form-urlencoded` bodies, so `express.urlencoded({ extended: true })` is required.

Proposed `Payment` model (`src/models/Payment.js`, collection `payments`):
- `order`: `ObjectId` ref `"Order"`, required, indexed
- `orderNumber`: String, required
- `customer`: `ObjectId` ref `"User"`, default `null`, indexed
- `customerName`: String, required; `customerEmail`, `customerPhone`
- `provider`: enum `["sslcommerz", "cash", "fake"]`
- `method`: enum `["card", "online", "cash"]`
- `status`: enum `["pending", "paid", "failed", "cancelled", "refunded"]`, default `"pending"`
- `amount`: integer poisha (≥ 0), `currency`: `"BDT"`
- `transactionId`: String (unique sparse, stores SSLCommerz `tran_id` or cash/fake ref)
- `valId`, `bankTranId`, `cardType`, `cardBrand` (populated from SSLCommerz validation response)
- `paidAt`, `refundId`, `refundedAt`, `timestamps: true`
- Indexes: `{ customer: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`, `{ order: 1 }`

Security & domain rules:
- **Never hardcode credentials:** `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWD` go in `.env` (gitignored) and are documented in `.env.example`.
- **Never trust client totals:** `POST /api/v1/payments/sslcommerz/init` calculates `total_amount` on the server from `FoodItem` + `RestaurantSetting` in poisha and formats BDT (`(total / 100).toFixed(2)`).
- **Server-side verification:** `success` and `ipn` callbacks call SSLCommerz's Order Validation API (`/validator/api/validationserverAPI.php`) with `val_id`, `store_id`, and `store_passwd`, verifying `status` (`VALID`/`VALIDATED`), matching `tran_id`, `currency === "BDT"`, and exact poisha amount before marking `Payment` + `Order` paid and confirming the order.
- **Sync across collections:** Creating a cash/fake order, marking cash paid, or refunding a cancelled order also creates/updates its `Payment` document so the `payments` table is always complete.
- **Role access:**
  - `/api/v1/payments/records` and `/admin/payment-records`: `manager` and `admin` only (`403` for `staff`/`customer`).
  - `/api/v1/payments/mine` and `/profile`: any authenticated user (only returns records where `customer === req.user.id`).

## Plan
1. Update `.env.example` with `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_LIVE`, `SERVER_PUBLIC_URL`, and `CLIENT_URL`.
2. Add `src/models/Payment.js` and add validation/index coverage in `test/models.test.js`.
3. Add `express.urlencoded({ extended: true })` to `src/app.js`.
4. Add `src/services/sslcommerz.service.js`:
   - `initSession(payload)` → POSTs form-encoded body to `/gwprocess/v4/api.php` (sandbox vs live from `SSLCOMMERZ_IS_LIVE`).
   - `validateTransaction(valId)` → GETs `/validator/api/validationserverAPI.php`.
   - Supports injecting a custom `fetch` implementation for offline automated tests.
5. Update `src/services/order.service.js` to sync `Payment` records when creating orders, marking cash paid, and refunding cancelled orders, and export reusable order preparation helpers for SSLCommerz init.
6. Extend `src/validationSchema/payment.schema.js`, `src/services/payment.service.js`, `src/controllers/payment.controller.js`, and `src/routes/payment.router.js`:
   - `GET /api/v1/payments/mine` (`authenticate`): paginated/recent payments for the signed-in user + total paid summary.
   - `GET /api/v1/payments/records` (`manager`, `admin`): paginated payments table with filters (`provider`, `status`, `range`, `search`) + status summary counts.
7. Add `src/validationSchema/sslcommerz.schema.js`, `src/controllers/sslcommerz.controller.js`, and `src/routes/sslcommerz.router.js` mounted at `/api/v1/payments/sslcommerz`:
   - `POST /init` (`authenticate`): creates pending `Order` + pending `Payment`, initiates SSLCommerz session, cleans up on init failure, returns `{ order, payment, gatewayUrl }`.
   - `POST /success`, `POST /fail`, `POST /cancel`, `POST /ipn` (public callbacks): validate with SSLCommerz, update `Payment` + `Order`, and redirect browser to `${CLIENT_URL}/payment/result?...` (or return 200 on IPN).
8. Write offline integration tests in `test/sslcommerz.test.js` covering init, server-side BDT calculation, init failure cleanup, success validation + `Payment` & `Order` sync, tampered-amount rejection, fail/cancel handling, IPN idempotency, `/api/v1/payments/records` role checks & filters, and `/api/v1/payments/mine` user scoping.
9. Client updates:
   - Extend `client/src/services/order.js` (`initSslCommerzPayment`) and `client/src/services/payment.js` (`listRecords`, `listMyPayments`).
   - Update `client/src/pages/customer/MenuPage.jsx` checkout to **Online Payment (SSLCommerz)** (redirects to `gatewayUrl`) and **Cash**.
   - Add `client/src/pages/customer/PaymentResultPage.jsx` (`/payment/result`): clears cart on `success`, preserves cart on `failed`/`cancelled` with retry CTA.
   - Add `client/src/pages/customer/ProfilePage.jsx` (`/profile`, `RequireAuth`): shows user details, quick links, and **My Payments** table from `GET /api/v1/payments/mine`. Update `client/src/components/layout/CustomerNavbar.jsx` so the user avatar/name links to `/profile` (and keep `/my-orders` accessible).
   - Add `client/src/pages/admin/PaymentRecordsPage.jsx` (`/admin/payment-records`, `RequireRole roles={['manager', 'admin']}`, sidebar item under Business Management): dedicated payment-maintenance table with summary KPIs, provider/status/range/search filters, pagination, detail modal (`tran_id`, `val_id`, `bank_tran_id`, `cardType`), and Mark Paid for pending cash payments.
   - Wire routes in `client/src/app/router.jsx` and add `/admin/payment-records`, `/profile`, and `/payment/result` to `client/scripts/render-check.mjs`.
10. Run `npm test`, `client/` `npm run lint`, `npm run build`, `npm run check:pages`, update `progress.md`, and commit.

## Files
- modify: `.env.example`, `src/app.js`, `src/services/order.service.js`, `src/services/payment.service.js`, `src/controllers/payment.controller.js`, `src/routes/payment.router.js`, `src/validationSchema/payment.schema.js`, `test/models.test.js`
- create: `src/models/Payment.js`, `src/services/sslcommerz.service.js`, `src/validationSchema/sslcommerz.schema.js`, `src/controllers/sslcommerz.controller.js`, `src/routes/sslcommerz.router.js`, `test/sslcommerz.test.js`
- modify: `client/src/services/order.js`, `client/src/services/payment.js`, `client/src/data/payments.js`, `client/src/pages/customer/MenuPage.jsx`, `client/src/components/layout/CustomerNavbar.jsx`, `client/src/components/layout/AdminSidebar.jsx`, `client/src/app/router.jsx`, `client/scripts/render-check.mjs`, `progress.md`
- create: `client/src/pages/customer/PaymentResultPage.jsx`, `client/src/pages/customer/ProfilePage.jsx`, `client/src/pages/admin/PaymentRecordsPage.jsx`

## API and data changes
New collection: `payments` (`src/models/Payment.js`).

New endpoints:
- `POST /api/v1/payments/sslcommerz/init` (`authenticate`) → `201 { order, payment, gatewayUrl }`
- `POST /api/v1/payments/sslcommerz/success|fail|cancel` → `302` redirect to `${CLIENT_URL}/payment/result?...`
- `POST /api/v1/payments/sslcommerz/ipn` → `200 { success: true }`
- `GET /api/v1/payments/records?page=1&limit=10&range=30d|7d|today|all&provider=&status=&search=` (`manager`, `admin`) → `{ records, summary, pagination }`
- `GET /api/v1/payments/mine?page=1&limit=10` (`authenticate`) → `{ payments, summary: { totalPaid, count }, pagination }`

## New dependencies
None (uses built-in Node `fetch` and Express `urlencoded`).

## How to verify
- Server (repo root): `npm test` — all existing tests plus updated `models.test.js` and new `test/sslcommerz.test.js` pass.
- Client (`client/`): `npm run lint`, `npm run build`, `npm run check:pages` (all 22 routes render cleanly).
- Manual (with `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWD` in `.env`):
  - Pay via SSLCommerz Sandbox from `/menu` → redirected to `/payment/result`, order + payment marked `paid`, cart cleared.
  - Visit `/profile` → see user profile and the new payment in **My Payments**.
  - As manager/admin, visit `/admin/payment-records` → inspect the payment table, filter by provider/status, open detail modal (`val_id`, `bank_tran_id`, `cardType`).

## Open questions
None — confirm if this matches what you want and say **"approve task 26"**.
