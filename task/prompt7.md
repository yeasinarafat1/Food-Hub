# Task 7: Create the backend Mongoose models for the restaurant domain
Status: Pending approval
Date: 2026-12-16

## Request
Create all necessary MongoDB models with Mongoose for the restaurant
management backend.

## Analysis

Current backend (`src/`) only has `models/User.js` (first_name, last_name,
email, phone_number, passwordHash) and the auth module. `test/app.test.js`
checks the health route, 404 and registration validation; no database is
needed for the current tests.

The client screens and demo data define the domain that needs models:

| Screen | Data today (client demo) | Model needed |
|---|---|---|
| Auth | user first/last name, email, phone, password | `User` (exists, extend) |
| Staff | name, email, phone, role (Admin/Manager/Staff), active | `User` with `role` + `isActive` |
| Customers | name, email, phone, orders/spent/history | `User` role `customer`; stats come from `Order` |
| Categories | name, description, icon, active, item count | `Category` |
| Food Menu | name, description, category, price, discount, available, featured | `FoodItem` |
| Tables & Reservations | table number, seats, status; reservation name, phone, time, guests, table, status | `Table`, `Reservation` |
| Orders | order id, customer/phone/email, type, table, items [{name, qty, price}], total, payment status, method, status | `Order` |
| Payments & Expenses | transaction id/method/amount/status; expense title/category/date/amount | payment embedded in `Order`; `Expense` |
| Settings | restaurant profile, tax %, service %, order preference toggles | `RestaurantSetting` (singleton) |
| Dashboard low stock | ingredient name, left count, threshold | `Ingredient` (optional — see open questions) |

Domain rules from `AGENTS.md` section 7 that the schemas must support:

1. Money is stored as integers in the smallest unit (poisha), never floats.
   Price, discount, unit price, totals, expense and payment amounts are all
   integers.
2. An order saves each item's name and price at the time of ordering
   (snapshot fields, with an optional reference to the current `FoodItem`).
3. Only valid order status transitions are allowed:
   `pending → confirmed → preparing → ready → completed`, with `cancelled`
   reachable from `pending`, `confirmed` or `preparing`; terminal states take
   no further transitions. The transition map lives with the `Order` model so
   the service can enforce it.
4. Roles are enforced on the server: `User.role` enum
   `admin | manager | staff | customer`, default `customer`. Registration
   keeps its current behaviour (no role from the request).

Conventions proposed for the new models:
- One file per model in `src/models/`, default export, `timestamps: true`,
  `versionKey: false` (same as `User.js`).
- Validation, enums, defaults and needed indexes declared in the schema.
- New fields in camelCase (JS standard, matches `client/src/data`); the
  existing `User` auth fields stay untouched so `services/index.js` and
  `validationSchema/auth.schema.js` keep working.
- Enum values stored as lowercase identifiers (`'dine-in'`, `'pending'`,
  `'paid'`), API responses will map to display labels later.
- No routes, controllers, services or Zod schemas in this task.

## Plan
1. Extend `src/models/User.js`:
   - `role`: enum `['admin', 'manager', 'staff', 'customer']`, default `'customer'`.
   - `isActive`: Boolean, default `true` (staff deactivate / customer block).
   - Keep the existing unique `email` index; add `{ role: 1, isActive: 1 }`.
2. Create `src/models/Category.js`:
   - `name` (required, trim, unique, 2–60), `description` (trim, max 200),
     `icon` (Material Symbols name, default `'restaurant_menu'`),
     `isActive` (default `true`), `sortOrder` (Number, min 0, default 0).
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
     `status` enum `['available', 'occupied', 'reserved']`, default `'available'`.
   - Index on `status`.
5. Create `src/models/Reservation.js`:
   - `customerName` (required, trim), `phone` (required, trim),
     `reservedAt` (Date, required), `guests` (integer 1–20, required),
     `table` (ObjectId ref `Table`, required), `user` (ObjectId ref `User`,
     optional), `status` enum `['pending', 'confirmed', 'cancelled', 'completed']`
     default `'pending'`, `notes` (trim, max 300).
   - Index `{ reservedAt: 1, status: 1 }`.
6. Create `src/models/Order.js`:
   - `orderNumber` (string, required, unique, e.g. `ORD-1001`; generation left
     to the order service).
   - Customer snapshot: `customer` (ObjectId ref `User`, optional),
     `customerName` (required), `customerPhone` (required),
     `customerEmail` (optional).
   - `type` enum `['dine-in', 'delivery']` required (no takeaway flow);
     `table` (ObjectId ref `Table`, optional) + `tableNumber` snapshot string;
     `deliveryAddress` (trim, optional for delivery).
   - `items` subdocument array (min 1): `menuItem` (ObjectId ref `FoodItem`,
     optional), `name` (required snapshot), `unitPrice` (required integer
     poisha snapshot), `quantity` (required integer 1–99), `lineTotal`
     (integer, set by a pre-validate hook as `unitPrice * quantity`).
   - Money integers (poisha) with defaults 0: `subtotal`, `taxAmount`,
     `serviceCharge`, `discountAmount`, `total`; a validator checks
     `total === subtotal + taxAmount + serviceCharge − discountAmount`.
   - Embedded payment: `payment.method` enum `['card', 'online', 'cash']`,
     `payment.status` enum `['pending', 'paid', 'refunded']` default
     `'pending'`, `payment.transactionId` (trim, optional),
     `payment.paidAt` (Date, optional).
   - `status` enum `['pending', 'confirmed', 'preparing', 'ready',
     'completed', 'cancelled']` default `'pending'`,
     `statusHistory` array `{ status, changedAt }` for tracking timestamps,
     `notes` (trim, max 300), `estimatedReadyAt` (Date, optional).
   - Export `ORDER_STATUS_TRANSITIONS` and add an instance method
     `canTransitionTo(nextStatus)`.
   - Indexes: `{ status: 1, createdAt: -1 }`, `{ customer: 1, createdAt: -1 }`,
     `{ createdAt: -1 }`, `{ 'payment.status': 1, createdAt: -1 }`.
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
     `serviceChargeBps` (integer 0–10000, default `500` = 5.00%) to keep rates
     as integers.
   - `preferences`: `acceptOnlineOrders`, `kitchenSoundAlerts`,
     `lowStockEmailAlerts` booleans, default `true`.
9. Create `src/models/Ingredient.js` (pending decision, question 4):
   - `name` (required, unique), `unit` (string, default `'pcs'`),
     `stockQuantity` (Number min 0), `lowStockThreshold` (Number min 0),
     `isActive` (default `true`); index `{ stockQuantity: 1, lowStockThreshold: 1 }`.
10. Create `test/models.test.js` using `node --test`, validating documents
    offline (no DB connection): defaults, required fields, enum rejection,
    integer money checks, `discountPrice < price`, order line/tOTAL
    computation, status transition helper, and schema indexes.
11. Run `npm test` and confirm the 3 existing tests still pass.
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
- create: `src/models/Ingredient.js` (if approved)
- create: `test/models.test.js` (schema validation tests)
- modify: `progress.md` (task record)
- modify: `task/prompt7.md` (status)

## API and data changes
No endpoints or request/response shapes change in this task. New MongoDB
collections created by the models: `categories`, `fooditems`, `tables`,
`reservations`, `orders`, `expenses`, `restaurantsettings`,
`ingredients` (if approved). `users` gains `role` and `isActive` with
backwards-compatible defaults (`customer`, `true`).

## New dependencies
None. Mongoose 9 is already installed.

## How to verify
```bash
npm test
node -e "import('./src/models/Order.js').then(m => console.log(Object.keys(m)))"
```
- `test/models.test.js` covers every model's required fields, enums,
  defaults, integer money validation, `FoodItem` discount rule, `Order` item
  totals/total consistency and allowed status transitions.
- All existing tests in `test/app.test.js` still pass (3/3).

## Open questions
1. **Field naming:** camelCase for new models (recommended) while keeping the
   existing `User` auth fields (`first_name`, `phone_number`, `passwordHash`)
   as they are. Or rename User's fields to camelCase in this task and update
   auth service/schema too?
2. **Enum values in DB:** store lowercase identifiers (`'dine-in'`,
   `'pending'`, `'paid'`; recommended) or the display strings used by the
   current client demo (`'Dine-In'`, `'Pending'`, `'Paid'`)?
3. **Payments:** embed payment in `Order` + derive the transactions list from
   orders (recommended), or add a separate `Payment` collection now?
4. **Inventory:** include the `Ingredient` model now for the dashboard's Low
   Stock Alerts, or leave inventory out until an inventory feature exists?
5. **Reservation table:** should `Reservation.table` be required (current
   demo always assigns one) or optional so a booking can be created before a
   table is assigned?
