# Task 7: Create the backend Mongoose models for the restaurant domain
Status: Pending approval
Date: 2026-12-16

## Request
Create all necessary MongoDB models with Mongoose for the restaurant
management backend, matching the agreed order/reservation design in `plan.md`
(delivery + dine-in with auto-assigned 1-hour table reservations).

## Analysis

Current backend (`src/`) only has `models/User.js` (first_name, last_name,
email, phone_number, passwordHash) and the auth module. `test/app.test.js`
checks the health route, 404 and registration validation; no database is
needed for the current tests.

Agreed flow (from `plan.md`): only two order types (`delivery`, `dine-in`); a
dine-in order is tied to a table reservation; the customer picks any start
time, the system auto-assigns the smallest free table that fits for 60 minutes
plus a 15-minute cleaning buffer, and returns the table number. Reservations
are confirmed immediately and customers can pre-order food. Delivery is free
for now with the fee left switchable in settings.

| Screen | Data today (client demo) | Model needed |
|---|---|---|
| Auth | user first/last name, email, phone, password | `User` (exists, extend) |
| Staff | name, email, phone, role (Admin/Manager/Staff), active | `User` with `role` + `isActive` |
| Customers | name, email, phone, orders/spent/history | `User` role `customer`; stats from `Order` |
| Categories | name, description, icon, active, item count | `Category` |
| Food Menu | name, description, category, price, discount, available, featured | `FoodItem` |
| Tables & Reservations | table number, seats, status; reservation name, phone, time, guests, table, status | `Table`, `Reservation` |
| Orders | order id, customer/phone/email, type, table, items, total, payment, status | `Order` |
| Payments & Expenses | transaction id/method/amount/status; expense title/category/date/amount | payment embedded in `Order`; `Expense` |
| Settings | restaurant profile, tax %, service %, order toggles | `RestaurantSetting` (singleton) |
| Dashboard low stock | ingredient name, left count, threshold | `Ingredient` |

Domain rules from `AGENTS.md` section 7 that the schemas must support:

1. Money is stored as integers in the smallest unit (poisha), never floats.
2. An order saves each item's name and price at the time of ordering
   (snapshot fields plus an optional reference to the current `FoodItem`).
3. Only valid order status transitions are allowed; the transition map lives
   with the `Order` model so the service can enforce it.
4. Roles are enforced on the server: `User.role` enum
   `admin | manager | staff | customer`, default `customer`.

Conventions for the new models:
- One file per model in `src/models/`, default export, `timestamps: true`,
  `versionKey: false` (same as `User.js`).
- Validation, enums, defaults and needed indexes declared in the schema.
- New fields in camelCase (matches `client/src/data`); existing `User` auth
  fields stay untouched so `services/index.js` and
  `validationSchema/auth.schema.js` keep working.
- Enum values stored as lowercase identifiers (`'dine-in'`, `'pending'`,
  `'confirmed'`).
- No routes, controllers, services or Zod schemas in this task.

## Plan
1. Extend `src/models/User.js`:
   - `role`: enum `['admin', 'manager', 'staff', 'customer']`, default `'customer'`.
   - `isActive`: Boolean, default `true`.
   - Keep the existing unique `email` index; add `{ role: 1, isActive: 1 }`.
2. Create `src/models/Category.js`:
   - `name` (required, trim, unique, 2–60), `description` (trim, max 200),
     `icon` (default `'restaurant_menu'`), `isActive` (default `true`),
     `sortOrder` (Number, min 0, default 0).
3. Create `src/models/FoodItem.js`:
   - `name` (required, trim, 2–100), `description` (trim, max 500),
     `category` (ObjectId ref `Category`, required, indexed),
     `price` (required, integer min 0, poisha),
     `discountPrice` (integer min 0 or null, must be less than `price`),
     `available` (default `true`), `featured` (default `false`),
     `imageUrl` (trim, default `''`).
   - Indexes: `{ category: 1, available: 1 }`, `{ featured: 1 }`.
4. Create `src/models/Table.js`:
   - `number` (string, required, unique, trim, uppercase, e.g. `T-01`),
     `seats` (integer 1–50, required),
     `status` enum `['available', 'occupied', 'reserved']`, default `'available'`,
     `isActive` (Boolean, default `true`),
     `bookingVersion` (integer, min 0, default 0; used as the per-table lock
     inside the booking transaction).
   - Indexes: `{ status: 1 }`, `{ seats: 1, isActive: 1 }`.
5. Create `src/models/Reservation.js`:
   - `customer` (ObjectId ref `User`, optional), `customerName` (required,
     trim), `phone` (required, trim), `guests` (integer 1–20, required),
     `table` (ObjectId ref `Table`, required; auto-assigned by the service),
     `startsAt` (Date, required), `durationMinutes` (integer, default 60),
     `endsAt` (Date, required; pre-validate hook sets
     `startsAt + durationMinutes`), `status` enum
     `['confirmed', 'seated', 'completed', 'cancelled', 'no-show']`,
     default `'confirmed'`, `notes` (trim, max 300), `cancelledAt` (Date).
   - Index `{ table: 1, startsAt: 1, endsAt: 1, status: 1 }`.
   - Export `RESERVATION_STATUSES` and `INACTIVE_RESERVATION_STATUSES`
     (`cancelled`, `no-show`, `completed`) for the availability query.
6. Create `src/models/Order.js`:
   - `orderNumber` (string, required, unique, e.g. `ORD-1001`; generation left
     to the order service).
   - Customer snapshot: `customer` (ObjectId ref `User`, optional),
     `customerName` (required), `customerPhone` (required),
     `customerEmail` (optional).
   - `type` enum `['dine-in', 'delivery']` required (no takeaway).
   - `reservation` (ObjectId ref `Reservation`, required when type is
     `dine-in`, null for delivery), `table` (ObjectId ref `Table`, optional),
     `tableNumber` (string snapshot, optional).
   - `deliveryAddress` subdocument `{ street, city, area, note }` (trim);
     required only when type is `delivery`.
   - `items` subdocument array (min 1): `menuItem` (ObjectId ref `FoodItem`,
     optional), `name` (required snapshot), `unitPrice` (required integer
     poisha snapshot), `quantity` (required integer 1–99), `lineTotal`
     (integer; parent pre-validate hook sets `unitPrice * quantity`).
   - Money integers (poisha) with defaults 0: `subtotal`, `taxAmount`,
     `serviceCharge`, `deliveryFee`, `discountAmount`, `total`; validator
     checks `total === subtotal + taxAmount + serviceCharge + deliveryFee -
     discountAmount`.
   - Embedded payment: `payment.method` enum `['card', 'online', 'cash']`
     default `'cash'`, `payment.status` enum `['pending', 'paid', 'refunded']`
     default `'pending'`, `payment.transactionId` (trim, optional),
     `payment.paidAt` (Date, optional).
   - `status` enum `['pending', 'confirmed', 'preparing', 'ready',
     'completed', 'cancelled']` default `'pending'`,
     `statusHistory` array `{ status, changedAt }` (default empty),
     `notes` (trim, max 300), `estimatedReadyAt` (Date, optional).
   - Export `ORDER_STATUSES`, `ORDER_STATUS_TRANSITIONS`, `ORDER_TYPES`, and
     add instance method `canTransitionTo(nextStatus)`.
   - Indexes: `{ status: 1, createdAt: -1 }`, `{ customer: 1, createdAt: -1 }`,
     `{ createdAt: -1 }`, `{ 'payment.status': 1, createdAt: -1 }`,
     `{ reservation: 1 }`.
7. Create `src/models/Expense.js`:
   - `title` (required, trim, 2–100), `category` enum
     `['ingredients', 'utilities', 'equipment', 'payroll', 'other']`
     default `'ingredients'`, `amount` (required integer poisha min 0),
     `date` (Date, required, default now), `note` (trim, max 300),
     `createdBy` (ObjectId ref `User`, optional).
   - Index `{ date: -1 }`.
8. Create `src/models/RestaurantSetting.js` (singleton):
   - `key` (string, unique, default `'default'`).
   - `profile`: `name`, `phone`, `email`, `address`, `hours` strings.
   - `taxBps` (integer 0–10000, default `800` = 8.00%) and
     `serviceChargeBps` (integer 0–10000, default `500` = 5.00%).
   - `deliveryFeeEnabled` (Boolean, default `false`), `deliveryFee` (integer
     poisha min 0, default 0) so admin can turn the charge on later.
   - `reservationDurationMinutes` (integer 15–240, default 60),
     `reservationBufferMinutes` (integer 0–60, default 15).
   - `preferences`: `acceptOnlineOrders`, `kitchenSoundAlerts`,
     `lowStockEmailAlerts` booleans, default `true`.
9. Create `src/models/Ingredient.js`:
   - `name` (required, unique, trim), `unit` (string, default `'pcs'`),
     `stockQuantity` (Number min 0, required), `lowStockThreshold` (Number
     min 0, required), `isActive` (Boolean, default `true`).
   - Index `{ stockQuantity: 1, lowStockThreshold: 1 }`.
10. Create `test/models.test.js` using `node --test`, validating documents
    offline (no DB connection): defaults, required fields, enum rejection,
    integer money checks, `discountPrice < price`, reservation `endsAt`
    computation, order line/TOTAL computation (with deliveryFee), status
    transition helper, and schema indexes.
11. Run `npm test` and confirm the existing tests still pass.
12. Set the task status to `Done` and update `progress.md`.

## Files
- modify: `src/models/User.js` (role, isActive, index)
- create: `src/models/Category.js`
- create: `src/models/FoodItem.js`
- create: `src/models/Table.js`
- create: `src/models/Reservation.js`
- create: `src/models/Order.js`
- create: `src/models/Expense.js`
- create: `src/models/RestaurantSetting.js`
- create: `src/models/Ingredient.js`
- create: `test/models.test.js` (schema validation tests)
- modify: `progress.md` (task record)
- modify: `task/prompt7.md` (status)

## API and data changes
No endpoints or request/response shapes change in this task. New MongoDB
collections created by the models: `categories`, `fooditems`, `tables`,
`reservations`, `orders`, `expenses`, `restaurantsettings`, `ingredients`.
`users` gains `role` and `isActive` with backwards-compatible defaults
(`customer`, `true`).

## New dependencies
None. Mongoose 9 is already installed.

## How to verify
```bash
npm test
node -e "import('./src/models/Order.js').then(m => console.log(Object.keys(m)))"
```
- `test/models.test.js` covers every model's required fields, enums,
  defaults, integer money validation, `FoodItem` discount rule, reservation
  `endsAt` hook, `Order` item totals/total consistency including
  `deliveryFee`, and allowed status transitions.
- All existing tests in `test/app.test.js` still pass (3/3).

## Open questions
None — decisions recorded in `plan.md` section 7. Confirmed choices:
only delivery + dine-in orders; any start time with 60-minute duration;
system auto-assigns the smallest fitting free table and returns its number;
instant confirmed reservations; optional pre-order food; dine-in pay at
restaurant by default; delivery fee free now with an admin setting to enable
it; 15-minute cleaning buffer.
