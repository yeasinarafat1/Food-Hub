# FoodHub — Restaurant Management System

A full-stack **MERN** (MongoDB, Express 5, React 19, Node.js) restaurant management platform and customer storefront built with **Tailwind CSS v4**, **Zod** validation, **JWT + httpOnly refresh-cookie authentication**, **BDT (`৳`)** currency (stored as integer **poisha**), **SSLCommerz Sandbox** online payments, and live kitchen **Stocks & Ingredients** tracking.

---

## Screenshots

### Customer Storefront

| Home Page | Menu & Checkout |
| :---: | :---: |
| ![Customer Home](docs/screenshots/customer-home.png) | ![Customer Menu](docs/screenshots/customer-menu.png) |

| Table Reservations |
| :---: |
| ![Table Reservations](docs/screenshots/customer-reservations.png) |

### Admin & Manager Panel

| Admin Dashboard (Live Stats & Low Stock Alerts) | Orders Management |
| :---: | :---: |
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Admin Orders](docs/screenshots/admin-orders.png) |

| Stocks & Ingredients | Payments & Expenses |
| :---: | :---: |
| ![Admin Stocks](docs/screenshots/admin-stocks.png) | ![Admin Payments and Expenses](docs/screenshots/admin-payments.png) |

| Payment Records (SSLCommerz & Cash Ledger) |
| :---: |
| ![Admin Payment Records](docs/screenshots/admin-payment-records.png) |

---

## Key Features

### Customer Storefront
- **Home & Seasonal Menu (`/`, `/menu`):** Browse categories, search/sort dishes, view item details with portion and add-on customizations, and manage a shared shopping cart.
- **Checkout & SSLCommerz Sandbox (`/menu#checkout`, `/payment/result`):**
  - Supports **Dine-In** (linked to a confirmed/seated reservation) and **Delivery** orders.
  - Server-side pricing, tax, and service charge calculation in integer **poisha** (never trusts client totals).
  - **Online Payment via SSLCommerz** (Card, bKash, Nagad, Rocket, Net Banking) with server-side Order Validation API verification, plus **Cash** payment.
- **Table Reservations (`/reservations`):** Date & 30-minute time-slot picker, live table availability check with atomic locking (60-minute slot + 15-minute buffer), guest or signed-in booking, and My Reservations list.
- **User Profile, Payments & Order Tracking (`/profile`, `/my-orders`):** Account details, full **My Payments** history (`GET /api/v1/payments/mine`), and live order status tracking.

### Admin & Manager Panel
- **Dashboard (`/admin/dashboard`):** Live KPIs (paid revenue, orders, uncompleted orders, customers), daily revenue chart, order status breakdown, popular dishes, recent orders, and live **Low Stock Alerts** with inline quick restock for managers/admins.
- **Orders Management (`/admin/orders`):** Filter/search orders, inspect item/payment details, advance statuses along valid transitions, mark cash orders paid, cancel with refund sync, and print receipts.
- **Food Menu & Categories (`/admin/menu`, `/admin/categories`):** Full CRUD with Multer image uploads (JPEG/PNG/WebP, max 5 MB) served at `/uploads`.
- **Stocks & Ingredients (`/admin/stocks`, Manager/Admin):** Dedicated `ingredients` catalog collection and `stocks` collection referencing ingredients; two-tab UI for managing ingredients and stock levels (`add` / `deduct` / `set` quick adjustments, low/out-of-stock status alerts).
- **Tables & Reservations (`/admin/tables`):** Floor plan management, live status cycling, and reservation status transitions (Seat / Complete / Cancel / No-show).
- **Payments & Expenses (`/admin/payments`, Manager/Admin):** Financial summary (paid revenue, operating expenses, net profit, payment method share), transactions table, and operating expense CRUD.
- **Payment Records (`/admin/payment-records`, Manager/Admin):** Dedicated ledger backed by the `payments` collection tracking SSLCommerz (`tran_id`, `val_id`, `bank_tran_id`, `card_type`) and cash payments, with filters and Mark Cash Paid.
- **Customers & User Management (`/admin/customers`, `/admin/users`):** Customer spending profiles and admin-only role/status management.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, MongoDB & Mongoose 9, Zod 4, bcrypt, JSON Web Tokens, Multer, express-rate-limit
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router 7
- **Payments:** SSLCommerz v4 Sandbox API + Cash
- **Testing & Quality:** Node built-in test runner (`node --test`), `oxlint`, Vite SSR route smoke test (`npm run check:pages`)

---

## Project Structure

```text
.
├── src/                      # Express 5 API server (ES modules)
│   ├── app.js                # Middleware, router mounts, error handler
│   ├── server.js             # Entry point (env, MongoDB connect, listen)
│   ├── common/               # AppError, dateRange, orderPricing, token helpers
│   ├── config/               # database.js, auth.js, upload.js
│   ├── controllers/          # Request parsing & response shaping
│   ├── middlewares/          # authenticate, authorize, validate, errorHandler
│   ├── models/               # Mongoose schemas (User, Category, FoodItem, Table,
│   │                         #   Reservation, Order, Payment, Expense, Ingredient,
│   │                         #   Stock, RestaurantSetting, Session)
│   ├── routes/               # /api/v1/* routers
│   ├── scripts/              # CLI seeders (seedAdmin, seedMenu, seedTables, seedStocks)
│   ├── services/             # Business logic, DB queries, SSLCommerz client
│   └── validationSchema/     # Zod request & query schemas
├── test/                     # node --test integration & model test suites
├── client/                   # React 19 + Vite 8 + Tailwind CSS v4 app
│   ├── src/
│   │   ├── app/              # Router & role guards
│   │   ├── components/       # Layouts & reusable UI primitives
│   │   ├── hooks/            # AuthProvider, CartProvider, useToast, etc.
│   │   ├── lib/              # Formatting (BDT ৳ / poisha), order & role helpers
│   │   ├── pages/            # customer/, admin/, auth/, NotFoundPage
│   │   └── services/         # API client layer
│   └── scripts/              # SSR route render check
├── docs/screenshots/         # README screenshots
├── .env.example              # Environment variable template
└── package.json
```

---

## Getting Started

### Prerequisites
- **Node.js** v20+ (tested on v22)
- **MongoDB** running locally (e.g., `mongodb://127.0.0.1:27017/foodhub`)

### 1. Configure environment variables
Copy `.env.example` to `.env` in the repository root and fill in your values:

```powershell
Copy-Item .env.example .env
```

Key variables:
- `PORT` (default `5001`)
- `MONGO_URI` (e.g. `mongodb://127.0.0.1:27017/foodhub`)
- `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `REFRESH_TOKEN_DAYS`, `REFRESH_TOKEN_SESSION_DAYS`
- `CORS_ORIGIN` (default `http://localhost:5173`)
- `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD`
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_LIVE=false`
- `SERVER_PUBLIC_URL=http://localhost:5001`, `CLIENT_URL=http://localhost:5173`

### 2. Install dependencies
```powershell
# Backend (repository root)
npm install

# Frontend
cd client
npm install
cd ..
```

### 3. Seed starter data (idempotent)
```powershell
npm run seed:admin    # Create/update the initial admin account from .env
npm run seed:menu     # Seed 5 categories and 8 dishes
npm run seed:tables   # Seed dining tables T-01..T-08
npm run seed:stocks   # Seed starter ingredients and stock levels
```

### 4. Run in development
Start the Express API server from the repository root:
```powershell
npm run dev           # http://localhost:5001
```

In a second terminal, start the React frontend:
```powershell
cd client
npm run dev           # http://localhost:5173 (proxies /api and /uploads to :5001)
```

---

## API Overview (`/api/v1`)

| Prefix | Highlights | Access |
| :--- | :--- | :--- |
| `/auth` | Register, login, refresh (httpOnly cookie), logout, `/me` | Public / Auth |
| `/users` | List users, update role & active status | Admin |
| `/categories` | Public active list, staff manage list, CRUD | Public / Staff / Manager+ |
| `/food-items` | Public menu, staff manage list, CRUD with image upload | Public / Staff / Manager+ |
| `/tables` | Floor plan list, create table, status updates | Staff+ / Manager+ |
| `/reservations` | Public availability & booking, `/mine`, staff management | Public / Auth / Staff+ |
| `/orders` | Server quote, order placement, `/mine`, `/stats`, status transitions | Public / Auth / Staff+ |
| `/customers` | Registered customer list & spending profile | Staff+ |
| `/payments` | `/mine`, `/summary`, `/transactions`, `/records` | Auth / Manager+ |
| `/payments/sslcommerz` | `/init`, `/success`, `/fail`, `/cancel`, `/ipn` | Auth / Gateway callbacks |
| `/expenses` | Operating expense CRUD & range filtering | Manager+ |
| `/ingredients` | Ingredient catalog CRUD | Manager+ |
| `/stocks` | `/alerts` (dashboard), stock CRUD & `add`/`deduct`/`set` adjust | Staff+ (alerts) / Manager+ |

---

## Testing & Verification

```powershell
# Backend test suite (69 tests across auth, models, menu, reservations, orders, payments, stocks, SSLCommerz)
npm test

# Frontend checks
cd client
npm run lint          # oxlint
npm run build         # Production Vite bundle
npm run check:pages   # SSR smoke test across all 22 routes
```
