# Roles and Permissions

Last updated: 2026-12-16
Source of truth for the role model: `src/models/User.js`
(`role: customer | staff | manager | admin`, plus `isActive`).

How it is enforced:
- **Client route guards** (`client/src/app/RouteGuards.jsx`) decide what a
  visitor can open and show the Access denied page for a wrong role. This is
  UX only, not security.
- **Server middleware** (`src/middlewares/auth.js`) is the real guard:
  `authenticate` verifies the access JWT and reloads the user (so role and
  `isActive` changes apply immediately), and `authorize(...roles)` restricts
  endpoints by role.

## Roles at a glance

| Role | Summary |
|---|---|
| **Guest** | Not signed in. Can browse the storefront, register and sign in. |
| **Customer** | Signed-in guest account. Can use the customer account pages. |
| **Staff** | Restaurant team member. Can open the admin shell except User Management. |
| **Manager** | Same access as Staff today. Reserved for manager-level reporting/settings later. |
| **Admin** | Full access, including User Management (roles and account status). |

## Capabilities matrix

Legend: Yes = allowed, No = blocked, Planned = agreed/next, not built yet.

| Capability | Guest | Customer | Staff | Manager | Admin |
|---|---|---|---|---|---|
| Browse home, menu and public pages (`/`, `/menu`) | Yes | Yes | Yes | Yes | Yes |
| Register an account (`/signup`) | Yes | No (redirected) | No (redirected) | No (redirected) | No (redirected) |
| Sign in (`/signin`) | Yes | No (redirected) | No (redirected) | No (redirected) | No (redirected) |
| Sign out | No | Yes | Yes | Yes | Yes |
| View own orders / account (`/my-orders`) | No (redirect to sign in) | Yes | Yes | Yes | Yes |
| Open the admin shell (`/admin/*`) | No (redirect to sign in) | No (Access denied) | Yes | Yes | Yes |
| Open User Management (`/admin/users`) | No | No | No (Access denied) | No (Access denied) | Yes |
| See the **User Management** sidebar item | No | No | No | No | Yes |
| Admin shell identity shows signed-in name, role and Sign out | No | No | Yes | Yes | Yes |
| Reserve a table with live availability | Yes (guest) | Yes (+ saved to My Reservations) | Via admin page | Via admin page | Via admin page |
| Manage reservations & floor plan (`/admin/tables`) | No | No | Yes (status updates, floor status, New Reservation) | Yes (+ Add Table) | Yes (+ Add Table) |
| Place a delivery or dine-in order | Planned (guest or customer) | Planned | — | — | — |
| Update order status | No | No | Planned | Planned | Planned |
| View menu categories (`/admin/categories`) | No | No | Yes | Yes | Yes |
| Add / hide / delete menu categories | No | No | No | Yes | Yes |
| Manage menu items with image upload (`/admin/menu`) | No | No | Read only | Yes | Yes |
| Manage staff, payments, reports | No | No | Planned | Planned | Planned |
| Change restaurant settings and delivery fee | No | No | No | No | Planned |

## Route access (client)

| Route | Who can open | Otherwise |
|---|---|---|
| `/`, `/menu` | Everyone | — |
| `/signin`, `/signup` | Guests only | Signed-in users go to their role home (`/admin/dashboard` for staff roles, `/` for customers) |
| `/my-orders` | Any signed-in user | Guest → `/signin` (returns here after login) |
| `/admin/dashboard`, `/admin/orders`, `/admin/menu`, `/admin/categories`, `/admin/tables`, `/admin/customers`, `/admin/staff`, `/admin/payments`, `/admin/reports`, `/admin/settings` | `staff`, `manager`, `admin` | Guest → `/signin`; `customer` → Access denied |
| `/admin/users` | `admin` only | Guest → `/signin`; `customer`, `staff`, `manager` → Access denied |
| Any unknown path | Everyone (404 page) | — |

Note: User Management, Categories, Food Menu and Tables & Reservations are
backed by the API. The other admin screens still use demo data and are open
to every staff role in the UI until their APIs exist.

## API access

### Auth (`/api/v1/auth`)

| Endpoint | Who | Notes |
|---|---|---|
| `POST /register` | Public | Always creates `role: customer`; ignores any role from the client. |
| `POST /login` | Public | Blocked (403) when `isActive` is false. |
| `POST /refresh` | Public (needs refresh cookie) | Blocked when the user is deactivated. |
| `POST /logout` | Public (needs refresh cookie) | Revokes the session and clears the cookie. |
| `GET /me` | Any signed-in active user | Returns the public user, never `passwordHash`. |

### Menu categories (`/api/v1/categories`)

| Endpoint | Who | Notes |
|---|---|---|
| `GET /api/v1/categories` | Public | Active categories only, sorted by `sortOrder` then name, paginated (`page`, `limit` max 100, `search`), each with `itemCount`. |
| `GET /api/v1/categories/manage` | `staff`, `manager`, `admin` | All categories including hidden, with `itemCount`, pagination and search. |
| `POST /api/v1/categories` | `manager`, `admin` | Create category; duplicate name -> 409. |
| `PATCH /api/v1/categories/:id` | `manager`, `admin` | Partial update, e.g. toggle `isActive`; duplicate name -> 409. |
| `DELETE /api/v1/categories/:id` | `manager`, `admin` | 400 while food items still reference the category. |

Client admin screen `/admin/categories` shows the list to every staff
role; Add Category, Hide/Activate and Delete controls only appear for
`manager` and `admin`.

### Food items (`/api/v1/food-items`)

| Endpoint | Who | Notes |
|---|---|---|
| `GET /api/v1/food-items` | Public | Available items only, with category, paginated (`page`, `limit` max 100, `category`, `search`, `featured`, `available`, `sort`). |
| `GET /api/v1/food-items/manage` | `staff`, `manager`, `admin` | All items including out-of-stock; same query params. |
| `POST /api/v1/food-items` | `manager`, `admin` | Multipart form; optional `image` field (JPEG/PNG/WebP, max 5 MB) stored under `uploads/food/` and served at `/uploads`. Prices are poisha integers. |
| `PATCH /api/v1/food-items/:id` | `manager`, `admin` | Partial multipart update; a new `image` replaces the old file, `removeImage=true` clears it. |
| `DELETE /api/v1/food-items/:id` | `manager`, `admin` | Deletes the item and its uploaded image file. |

Client admin screen `/admin/menu` reads from `/manage` and shows
Add/Edit/Delete only to `manager` and `admin`; `/menu` reads the public
endpoint.

### Tables (`/api/v1/tables`)

| Endpoint | Who | Notes |
|---|---|---|
| `GET /api/v1/tables` | `staff`, `manager`, `admin` | Floor plan list sorted by number, paginated; filters `status`, `isActive`. |
| `POST /api/v1/tables` | `manager`, `admin` | Create table (`number`, `seats`); duplicate number -> 409. |
| `PATCH /api/v1/tables/:id` | `staff`, `manager`, `admin` | Update live floor `status` (`available | occupied | reserved`). |

### Reservations (`/api/v1/reservations`)

| Endpoint | Who | Notes |
|---|---|---|
| `GET /api/v1/reservations/availability?startsAt=&guests=` | Public | Future slot check; returns `{ available, startsAt, endsAt, table }` using 60 min slot + 15 min buffer (from `RestaurantSetting`) and smallest fitting active table. |
| `POST /api/v1/reservations` | Public (optional auth) | Guest booking or signed-in customer (attached to `customer`); staff/admin tokens do not attach a customer. Auto-assigns table atomically; 409 when no table is free. |
| `GET /api/v1/reservations/mine` | Any signed-in user | Own reservations (`customer` matches the signed-in user), soonest first, with table. |
| `GET /api/v1/reservations` | `staff`, `manager`, `admin` | Paginated list; filters `status`, `search` (name/phone), `from`, `to`, `sort` (`asc`/`desc`). |
| `PATCH /api/v1/reservations/:id/status` | `staff`, `manager`, `admin` | Transitions `confirmed -> seated | cancelled | no-show`, `seated -> completed`; `no-show` only 15 min after start; terminal states cannot change. |

Client forms `/my-orders#reservations` and `/admin/tables` check availability
before enabling submit; the server re-checks atomically. `npm run seed:tables`
seeds T-01..T-08.

### User Management (`/api/v1/users`)

All routes require `authenticate` + `authorize('admin')`.
Guest → 401; `customer`, `staff`, `manager` → 403.

| Endpoint | Admin only | Rules |
|---|---|---|
| `GET /api/v1/users` | Yes | Paginated list (`page`, `limit` max 50, `search`, `role`, `isActive`); public fields only. |
| `PATCH /api/v1/users/:id` | Yes | Body `{ role?, isActive? }`; role in `customer | staff | manager | admin`. |

User Management rules:
- An admin **cannot** change their own role or deactivate themselves (400),
  so there is always at least one active admin.
- Deactivating a user revokes all their refresh sessions; they are signed out
  and blocked from signing in until reactivated.
- Role changes take effect on the next request (the user is reloaded from the
  database on every request).
- Admins can change the role of, and deactivate/reactivate, other admins.

## First admin

The first admin is not created through the API; it is seeded from `.env`:

```bash
npm run seed:admin   # src/scripts/seedAdmin.js
```

Reads `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`,
`ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD` and creates/updates an active `admin`
(hashed password, existing sessions revoked). Re-running is safe.

## Planned role rules for the next tasks

These follow `plan.md` and are not implemented yet:

- **Orders**
  - Guests or customers can create a delivery order or a dine-in order linked
    to a reservation and optionally pre-order food.
  - Customers can view only their own orders.
  - `staff`, `manager`, `admin` can view all orders and move order status
    along valid transitions.
- Reservation booking and status management are implemented (above);
  customer self-cancel is not included.
- **Restaurant management** (menu, tables, customers, staff, payments,
  reports): `staff`, `manager`, `admin` can read; writes restricted to
  `manager`/`admin` where decided. Category and food item rules are
  implemented (above).
- **Restaurant settings and delivery fee toggle**: `admin` only.
- Every one of those APIs must enforce `authorize(...)` on the server, not
  just hide UI controls.
