# Task 14: Order system with fake payment processing and checkout wiring
Status: Done
Date: 2026-12-17

## Request
Build the order flow with a fake payment processor, wire the customer checkout to place real orders, show customers their real orders, and wire admin order management to the API.

## Analysis
- `Order` model already exists (`src/models/Order.js`) with orderNumber, customer fields, `type` (`dine-in | delivery`), reservation/table, deliveryAddress, items snapshot (name/unitPrice/quantity/lineTotal), subtotal/tax/service/delivery fee/discount/total validation, payment (`method: card|online|cash`, `status: pending|paid|refunded`, transactionId, paidAt), status enum + transition map, statusHistory, notes. `RestaurantSetting` has `taxBps` (default 800 = 8%), `serviceChargeBps` (default 500 = 5%), `deliveryFeeEnabled`/`deliveryFee`.
- There is no order/payment service, route, validation or test yet. `POST /api/v1/orders`, `/mine`, list and status endpoints from `plan.md` are missing.
- Customer `MenuPage` checkout is demo: fake `DINING_TABLES` select, single text input for payment, `placeOrder` only shows a toast. Cart starts with demo lines from `data/menu.js` whose numeric ids are not Mongo ids. Cart customization (Large +$4, Truffle Aioli +$1.50) currently uses client-computed prices; the server must calculate all prices itself.
- Customer `/my-orders` still renders demo `ACTIVE_ORDER` / `PAST_ORDERS`; admin `/admin/orders` uses demo `data/orders.js` with local status changes.
- Order model has no item options snapshot and payment has no refund fields; both need small additions.
- Fake payment needs a clear test path: card success + card decline, online always succeeds, cash stays pending until staff mark paid; paid orders get a fake refund when cancelled.
- `plan.md` rules: server recalculates all totals; money is integer poisha; items snapshot name+price; only valid order statuses; delivery and dine-in only (no takeaway); dine-in must reference a confirmed/seated reservation; delivery cannot reference a reservation; delivery fee 0 unless enabled in settings.

## Plan
1. **Model tweaks**
   - `Order` item schema: add `options: [String]` (default `[]`) snapshot of chosen labels.
   - `Order` payment schema: add `refundId` (String, default `""`) and `refundedAt` (Date, default `null`).
2. **Server menu option pricing** (`src/common/orderPricing.js` or in order service):
   - Portions: `standard` +0, `large` ("Double / Large") +400 poisha.
   - Extras: `aioli` ("Extra Truffle Aioli") +150 poisha, `gluten-free` ("Gluten-Free Preparation") +0.
   - Client sends only codes (`portion`, `extras`) and `menuItem` id + `quantity`; server ignores any client price and looks up each `FoodItem` price (`discountPrice ?? price`), rejects missing/unavailable items.
3. **Fake payment service** (`src/services/fakePayment.service.js`):
   - `chargeFakePayment({ method, amount, card })`:
     - `cash` → `{ status: "pending", transactionId: "", paidAt: null }`.
     - `online` → always succeeds: `{ status: "paid", transactionId: "FAKE-ONL-...", paidAt }`.
     - `card` → requires cardNumber, cardholderName, expiry `MM/YY` (future), cvc 3–4 digits. Test card ending `0002` (`4000 0000 0000 0002`) declines with `402 Payment declined by fake processor`; any other valid card (e.g. `4242 4242 4242 4242`) succeeds with `FAKE-CARD-...`.
     - Never stores or logs the card number; only transactionId/payment status are saved.
     - Configurable delay via `FAKE_PAYMENT_DELAY_MS` (default 400ms; tests set 0).
   - `refundFakePayment({ transactionId, amount })` → `{ refundId: "FAKE-REF-...", refundedAt }`.
4. **Order service** (`src/services/order.service.js`):
   - Quote/total builder shared by `POST /quote` and `POST /`: load items from DB, compute unitPrice/lineTotal/subtotal; read `RestaurantSetting` (`DEFAULT_SETTING_KEY`): `taxAmount = round(subtotal * taxBps / 10000)`, `serviceCharge = round(subtotal * serviceChargeBps / 10000)`; `deliveryFee` only for delivery when `deliveryFeeEnabled`; total = subtotal + tax + service + deliveryFee (discount 0).
   - `quoteOrder(data)` → totals breakdown + priced lines (no DB write).
   - `createOrder({ data, user })`:
     - Validate delivery address vs dine-in reservation; dine-in reservation must exist and be `confirmed`/`seated`; if the reservation has a `customer` and the caller is a signed-in customer, it must match (403). Delivery rejects `reservationId`.
     - For dine-in copy table from reservation + `tableNumber` snapshot; for delivery snapshot address.
     - Fake charge payment before inserting (declined → 402, no order saved). On success insert order with `status: "pending"`, `statusHistory: [{ status: "pending" }]`, unique orderNumber `ORD-YYYYMMDD-XXXX` (retry on duplicate).
     - Assign `customer` only for signed-in `customer` role (staff/guest null); customerName/phone/email from form.
   - `listMyOrders(customerId)` → own orders newest first.
   - `listOrders(query)` → staff paginated list, filters `status`, `type`, `paymentStatus`, `search` (orderNumber/customerName/customerPhone), `from`/`to`, sort newest first.
   - `updateOrderStatus(id, nextStatus)` → enforces `ORDER_STATUS_TRANSITIONS`, appends `statusHistory`; cancelling a `paid` order runs fake refund (`payment.status = "refunded"`, `refundId`, `refundedAt`); cancelling pending cash leaves payment pending.
   - `markOrderPaid(id)` → only for `payment.status === "pending"` cash orders; sets `paid`, `paidAt`, transactionId `FAKE-CASH-...`; rejects if cancelled/refunded/already paid.
   - Reservation cancellation integration: in `reservation.service.updateReservationStatus` when status becomes `cancelled`, find linked active orders; if any is `preparing`/`ready` reject cancellation (400) so food is not wasted; otherwise move `pending`/`confirmed` linked orders to `cancelled` (refunding paid ones).
5. **Validation (`src/validationSchema/order.schema.js`)**:
   - `orderItemSchema`: `menuItem` ObjectId, `quantity` 1–99 int, `portion` enum default standard, `extras` array of enum unique max 2.
   - `createOrderSchema` / `quoteSchema`: `type` enum dine-in/delivery, `items` 1–50, `customerName` 2–100, `customerPhone` 3–30, `customerEmail` optional email/default "", `notes` max 300, `reservationId` optional ObjectId, `deliveryAddress` `{ street, city, area, note }`; `payment: { method: card|online|cash, card?: { cardNumber, cardholderName, expiry, cvc } }`; refinements: delivery requires street+city and no reservationId; dine-in requires reservationId and payment method still card/online/cash (cash default? method required/default cash).
   - `listOrdersQuerySchema`: page, limit (max 100), status, type, paymentStatus, search, from, to.
   - `updateOrderStatusSchema`, `updatePaymentStatusSchema` (`{ status: "paid" }` for now).
6. **Routes/controllers** (`order.router.js` mounted at `/api/v1/orders`):
   - `POST /quote` public (validated).
   - `POST /` optional auth (guest delivery allowed; signed-in customer attached; staff/admin tokens do not attach customer).
   - `GET /mine` authenticate.
   - `GET /` authenticate + authorize staff/manager/admin.
   - `PATCH /:id/status` staff+.
   - `PATCH /:id/payment` staff+ (mark cash paid).
   - Order response shape: `{ id, orderNumber, customerName, customerPhone, customerEmail, type, status, payment: { method, status, transactionId, paidAt, refundId, refundedAt }, items: [{ menuItem, name, unitPrice, quantity, lineTotal, options }], subtotal, taxAmount, serviceCharge, deliveryFee, discountAmount, total, table: { id, number } | null, deliveryAddress | null, reservation | null, notes, statusHistory, createdAt }`.
7. **Tests (`test/orders.test.js` on `foodhub_orders_test`)**:
   - quote ignores client prices, prices large/extras correctly, rejects unavailable/unknown items, applies settings tax/service/delivery fee.
   - delivery order with fake card `4242...` → 201 paid + transactionId; card `4000...0002` → 402 and no order saved; invalid card fields 400; online paid; cash pending.
   - dine-in order requires confirmed/seated reservation, copies table number, rejects delivery with reservation, rejects customer mismatch; guest delivery attaches no customer; signed-in customer attaches.
   - `/mine` own orders only, guest 401; admin list role checks, filters, search, pagination.
   - status transitions valid/invalid; cancel paid refunds fake; cancel cash pending no refund; mark paid works only for pending cash.
   - concurrent order numbers unique; cancelling reservation cancels linked pending/confirmed orders (and refunds), rejects if linked order preparing.
8. **Client services/helpers**:
   - `client/src/services/order.js`: `quoteOrder`, `createOrder`, `listMyOrders`, `listOrders`, `updateOrderStatus`, `markOrderPaid`.
   - `client/src/lib/order.js`: status labels/tones, payment labels/tones, status action map, `formatOrderDateTime`, order number/type helpers.
   - Remove demo cart seed: `CartProvider` starts empty; lines keep `{ id, qty, unitPrice, options, portion, extras, dish }`; `DishDetailDialog` passes `{ qty, portion, extras, options }`; `CartProvider.add` supports structured selection + line key.
9. **Customer checkout (`client/src/pages/customer/MenuPage.jsx`)**:
   - Order type: only Dine-In and Delivery (remove Takeaway from `data/menu.js`).
   - Dine-in: signed-in customer picks one of their upcoming `confirmed`/`seated` reservations (fetched via `reservationService.listMyReservations`); guests see "Sign in and reserve a table to order dine-in" with links; signed-in without reservation see "Reserve a table first"; server still validates.
   - Delivery: street, city, area, delivery note fields.
   - Contact: name, phone prefilled from signed-in user (editable), optional email.
   - Payment method: card / online / cash; card shows cardholder name, card number, expiry, CVC + clear fake-card hint (4242 success, 4000...0002 decline); online note "Fake online payment always succeeds"; cash note "Pay at restaurant / on delivery".
   - Server quote: call `/orders/quote` whenever cart/order type changes (debounce) and display server subtotal, tax, service charge, delivery fee, total; disable submit while quoting/error.
   - Submit calls `POST /orders`; show processing state; on 402 show inline payment error and keep cart; on success clear cart and show confirmation panel with order number, status, payment status/transaction id, total and link to `/my-orders`. Guests can order delivery and see confirmation only.
10. **Customer My Orders (`client/src/pages/customer/OrdersPage.jsx`)**:
    - Replace demo order tracking/history with real `GET /orders/mine` for signed-in users: list orders with order number, type/table or delivery, items, totals, payment badge, status badge and status steps; refresh button; keep reservation section as-is. Remove `ACTIVE_ORDER`/`PAST_ORDERS` usage from page (data file stays or noted unused).
11. **Admin Orders (`client/src/pages/admin/OrdersPage.jsx`)**:
    - Wire to `GET /orders`: table/filters (status chips, type select, payment status maybe dropdown), search, pagination, loading/error/empty; row opens drawer with items + options, customer/contact, delivery address or table/reservation, payment details (method, status, fake transaction ID, refund ID), server totals.
    - Actions: status change limited to allowed next statuses (buttons or select) with confirm for Cancel; Cancel paid order mentions fake refund; Mark Paid button for pending cash; toast + refresh list.
    - Printable receipt modal uses real order; remove demo data imports; update `client/scripts/render-check.mjs` expectation for `/admin/orders` (loading state) and any changed headings.
12. **Docs/checks**: update `ROLES.md` with order endpoints/roles/fake payment test cards, `.env.example` optional `FAKE_PAYMENT_DELAY_MS`, `progress.md`, readme notes (`TABLES_RESERVATIONS.md` unaffected); run tests, lint, check:pages, build; live browser verification booking/order/payment decline/success/admin flow; clean test data; commit.

## Files
- modify: `src/models/Order.js` (options, refund fields)
- create: `src/services/fakePayment.service.js`, `src/services/order.service.js`
- create: `src/controllers/order.controller.js`, `src/routes/order.router.js`
- create: `src/validationSchema/order.schema.js`
- modify: `src/services/reservation.service.js` (cancel linked orders)
- modify: `src/app.js` (mount `/api/v1/orders`)
- create: `test/orders.test.js`
- create: `client/src/services/order.js`, `client/src/lib/order.js`
- modify: `client/src/hooks/CartProvider.jsx`, `client/src/pages/customer/MenuPage.jsx`
- modify: `client/src/pages/customer/OrdersPage.jsx`
- modify: `client/src/pages/admin/OrdersPage.jsx`
- modify: `client/src/data/menu.js` (remove Takeaway, demo cart/table leftovers as needed)
- modify: `client/scripts/render-check.mjs`, `ROLES.md`, `progress.md`, `.env.example`
- modify: `task/prompt14.md` (status)

## API and data changes
New endpoints under `/api/v1/orders`: `POST /quote` (public), `POST /` (public/optional auth), `GET /mine` (auth), `GET /` (staff+), `PATCH /:id/status` (staff+), `PATCH /:id/payment` (staff+).
Order model additions: item `options: [String]`; payment `refundId`, `refundedAt`.
New env (optional): `FAKE_PAYMENT_DELAY_MS`.

## New dependencies
None.

## How to verify
- `npm test` (new orders suite + existing suites).
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Live in headless Chrome: add dishes + customization, checkout delivery with card 4242 success (confirmation shows order number/paid), cart clears; decline with 4000...0002 shows payment error and keeps cart; cash order pending; dine-in requires reservation and shows table; `/my-orders` lists real order/status; admin `/admin/orders` lists/filters order, advances status, marks cash paid, cancels paid order → refund shown; clean up smoke test orders/users.

## Open questions
- Apply the settings `serviceChargeBps` (5%) to both dine-in and delivery orders, with tax 8% on the food subtotal? (Default plan: yes, client shows both lines from server quote.)
- OK with fake test cards `4242 4242 4242 4242` (success) and `4000 0000 0000 0002` (decline)?
- Dine-in checkout requires a signed-in customer with an existing confirmed/seated reservation (booked on `/my-orders#reservations`) — confirm this flow?
