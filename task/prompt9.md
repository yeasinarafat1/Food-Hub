# Task 9: Role-based access, signed-in admin identity, first-admin seed and User Management
Status: Done
Date: 2026-12-16

## Request
Work on roles: protect the app routes by role, use the signed-in user in the
admin shell instead of the mock identity, seed the first admin from
credentials kept in `.env` with one command, and add a User Management screen
where an admin can manage user roles (and account status).

## Analysis

### Current state
- Auth from task 8 works: `/api/v1/auth/*`, access JWT in memory, refresh
  cookie/session, `AuthProvider` + `useAuth` with `{ user, status, role }`.
  `user.role` is one of `customer | staff | manager | admin`.
- Backend `authenticate` and `authorize(...roles)` middleware exist, but
  `authorize` is not used anywhere yet (no admin API routes exist).
- Client routing (`client/src/app/router.jsx`) has no guards:
  - anyone can open `/admin/*` and `/my-orders`;
  - signed-in users can still open `/signin` and `/signup`;
  - after login the redirect ignores where the user was going.
- Admin shell still shows the mock identity: `AdminSidebar` bottom block
  ("DM / Daniel Mercer / Admin") and `AdminTopbar` avatar/name are hardcoded,
  and there is no sign-out action in the admin shell.
- No admin account exists in the database, and no seed command exists.
- `.env.example` has the auth/DB keys; no admin seed keys yet.
- There is no user management backend or screen: `User.role`/`isActive`
  exist in the model but nothing can list users or change roles.
- `client/scripts/render-check.mjs` (SSR smoke test) wraps routes in
  `AuthProvider`, which stays in `status: 'loading'` on the server because
  the refresh effect never runs — guarded routes need a deliberate state in
  that script or their expected text will disappear.

### Proposed approach

**1. First admin from env + seed command**
- New env keys (documented in `.env.example`, real values only in local
  gitignored `.env`):
  `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`,
  `ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD`.
- New script `src/scripts/seedAdmin.js`, run with `npm run seed:admin`
  (`node ./src/scripts/seedAdmin.js`). This adds a new `src/scripts/` folder
  (section 4 of `AGENTS.md` will be updated to list it).
- Script behaviour:
  - Load `.env`, require `ADMIN_EMAIL` and `ADMIN_PASSWORD` (min 8 chars) and
    validate names/phone with the same rules as registration; fail with a
    clear message if missing/invalid.
  - Connect MongoDB, hash the password with bcrypt (12 rounds), then upsert
    the user by email with `role: 'admin'`, `isActive: true`, and the
    name/phone from env. Re-running updates the credentials from env
    (idempotent seed) and revokes that user's existing refresh sessions.
  - Print only "Admin seeded: <email>" (never the password or hash), close
    the connection, exit non-zero on failure.
- Local `.env` gets generated admin values so the command works right away
  (values stay local, not committed or printed).

**2. Backend role enforcement + User Management API**
- `authorize(...roles)` tests: missing user -> 401, wrong role -> 403,
  allowed role -> passes.
- New admin-only user management API (all routes require `authenticate` +
  `authorize('admin')`):
  - `GET /api/v1/users?page=&limit=&search=&role=&isActive=`
    -> paginated list, default 10 per page (max 50), search on name/email,
    optional role/status filters; returns public user fields only
    (`id, first_name, last_name, email, phone_number, role, isActive,
    createdAt`), never `passwordHash`.
  - `PATCH /api/v1/users/:id` body `{ role?, isActive? }` (at least one):
    validates role in `customer | staff | manager | staff | admin`, updates
    the user, and:
    - blocks an admin from changing their own role or deactivating
      themselves (400) so the system cannot lose its last admin by accident;
    - revokes all refresh sessions of a user when they are deactivated;
    - returns the updated public user.
  - Role changes take effect immediately because `authenticate` reloads the
    user from the DB on every request.
- New files: `src/validationSchema/user.schema.js` (`listUsersQuerySchema`,
  `updateUserSchema`), `src/services/user.service.js`,
  `src/controllers/user.controller.js`, `src/routes/user.router.js`; mount
  at `/api/v1/users` in `src/app.js`; tests in `test/users.test.js` against
  the local `foodhub_auth_test`-style test DB (role checks, pagination,
  search, self-change guard, deactivation revoking sessions).

**3. Client route guards**
- New `client/src/app/RouteGuards.jsx`:
  - `RequireAuth`: while `status === 'loading'` show a centered loading
    state; if guest redirect to `/signin` saving `state.from`; otherwise
    render children.
  - `RequireRole({ roles })`: uses `RequireAuth` semantics, then if the
    user's role is not allowed shows a friendly `AccessDeniedPage`
    (403-style card with Home + Sign out) instead of a silent redirect.
  - `GuestOnly`: for `/signin` and `/signup`; authenticated users are
    redirected to their role home (`/admin/dashboard` for staff roles,
    `/` otherwise).
- Router changes:
  - `/admin` layout route wrapped in `RequireRole` with roles
    `admin, manager, staff` (all admin-shell staff roles).
  - `/admin/users` additionally wrapped in `RequireRole` with role `admin`
    only.
  - `/my-orders` wrapped in `RequireAuth` (any signed-in user).
  - `/signin` and `/signup` wrapped in `GuestOnly`.
- Login/register redirect: use `location.state.from` when present and the
  role is allowed there, otherwise the role home. Guest opening
  `/admin/orders` -> `/signin` -> staff login returns to `/admin/orders`;
  customer login goes to `/` instead (never bounces through an admin URL).

**4. Real identity in the admin shell**
- `AdminSidebar`: bottom profile shows the signed-in user's initials, full
  name and role label (Admin / Manager / Staff) plus a Sign out action.
- `AdminTopbar`: initials and name from the signed-in user.
- Sign out clears the session and navigates to `/signin`.
- `AccessDeniedPage` (`client/src/pages/AccessDeniedPage.jsx`): 403 card with
  a short message, link home and sign-out button.

**5. Admin User Management screen**
- `AdminSidebar` gets a new entry "User Management"
  (`/admin/users`, icon `manage_accounts`) in the System group, shown only
  when the signed-in user's role is `admin`.
- New `client/src/pages/admin/UsersPage.jsx`, built from the existing admin
  UI primitives (PageHeader, FilterChips, TableCard/Table stacked mobile
  rows, Pagination, Badge, Button, Select, Toast, EmptyState):
  - Role filter chips (All / Admin / Manager / Staff / Customer) with counts
    from the API; search field; loading, empty and error states.
  - Table columns: User (avatar initials + full name), Email, Phone, Role
    (inline Select to change role, disabled on own row), Status badge, and
    Actions (Activate / Deactivate button, disabled on own row); confirmation
    is not required for role change, deactivation confirms via existing
    modal pattern.
  - Changes call the API, update the row from the response and confirm with
    a toast; API errors are shown inline.
  - Uses `services/user.js` (`listUsers`, `updateUser`) with the in-memory
    access token from `useAuth`; no `fetch` in components.
- New `client/src/services/user.js`.
- Add `/admin/users` to `render-check.mjs` with an admin auth context.

**6. Verification script**
- `client/scripts/render-check.mjs`: provide an explicit `AuthContext` state
  per route (admin user for `/admin/*`, customer for `/my-orders`, guest for
  public/auth pages) so every route still SSR-renders its expected text.

## Plan
1. Update `.env.example` with the `ADMIN_*` keys and add generated values to
   local `.env` (gitignored).
2. Add `src/scripts/seedAdmin.js` and the `seed:admin` npm script; update
   `AGENTS.md` section 4 to include `src/scripts/`.
3. Add backend tests for `authorize(...roles)` and the user management API.
4. Add `src/validationSchema/user.schema.js`, `src/services/user.service.js`,
   `src/controllers/user.controller.js`, `src/routes/user.router.js`, mount
   `/api/v1/users` in `src/app.js`.
5. Create `client/src/app/RouteGuards.jsx` (`RequireAuth`, `RequireRole`,
   `GuestOnly`) and `client/src/pages/AccessDeniedPage.jsx`.
6. Wrap routes in `client/src/app/router.jsx`; update SignInPage/SignUpPage
   to honour `state.from` with role checking.
7. Replace hardcoded admin identity in `AdminSidebar.jsx` and
   `AdminTopbar.jsx` with `useAuth()` user + Sign out action; add the
   admin-only User Management nav entry.
8. Create `client/src/services/user.js` and
   `client/src/pages/admin/UsersPage.jsx`; map `/admin/users`.
9. Update `client/scripts/render-check.mjs` to seed the auth context per
   route and add the new route.
10. Verify:
    - `npm run seed:admin` creates the admin; re-running updates it without
      duplicating; wrong/missing env fails cleanly.
    - Login with the seeded admin lands on `/admin/dashboard` with the real
      name/role in the shell; Sign out returns to `/signin`.
    - Guest on `/admin/orders` or `/my-orders` is sent to `/signin`; customer
      on `/admin/orders` sees the Access denied page; staff returns to
      `/admin/orders` after login; signed-in user on `/signin` is redirected.
    - Admin opens `/admin/users` from the sidebar, sees seeded/registered
      users, changes a customer to staff and back, deactivates and reactivates
      a user, search and role filters work, self role/status controls are
      disabled; non-admin cannot open `/admin/users` (Access denied) and the
      API returns 403.
    - `npm test`, client `lint`, `build`, `check:pages` pass; headless Chrome
      pass with no console errors.
11. Set task status `Done`, update `progress.md`, commit.

## Files
- modify: `.env.example`, local `.env` (gitignored)
- modify: `package.json` (add `seed:admin` script)
- create: `src/scripts/seedAdmin.js`
- modify: `AGENTS.md` (section 4 tree: `src/scripts/`)
- create: `src/validationSchema/user.schema.js`
- create: `src/services/user.service.js`
- create: `src/controllers/user.controller.js`
- create: `src/routes/user.router.js`
- modify: `src/app.js` (mount `/api/v1/users`)
- modify: `test/auth.test.js` (authorize middleware tests)
- create: `test/users.test.js` (user management API tests)
- create: `client/src/app/RouteGuards.jsx`
- create: `client/src/pages/AccessDeniedPage.jsx`
- create: `client/src/pages/admin/UsersPage.jsx`
- create: `client/src/services/user.js`
- modify: `client/src/app/router.jsx`
- modify: `client/src/pages/auth/SignInPage.jsx`, `SignUpPage.jsx`
- modify: `client/src/components/layout/AdminSidebar.jsx`, `AdminTopbar.jsx`
- modify: `client/scripts/render-check.mjs`
- modify: `progress.md`, `task/prompt9.md`

## API and data changes
- New admin-only endpoints:
  - `GET /api/v1/users?page=1&limit=10&search=&role=&isActive=`
    -> 200 `{ success, data: { users: [...], pagination: { page, limit, total, totalPages } } }`
  - `PATCH /api/v1/users/:id` `{ role?, isActive? }`
    -> 200 `{ success, message, data: { user } }`
  - Errors: 400 validation/self-change, 401 unauthenticated, 403 non-admin,
    404 unknown user.
- `users` collection gets the seeded first admin (`role: 'admin'`).
- New env names: `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`,
  `ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD`.

## New dependencies
None.

## How to verify
```bash
npm run seed:admin
npm test
cd client && npm run lint && npm run check:pages && npm run build
```
Headless Chrome with server (`5001`) and client (`5173`) running:
- guest `/admin/orders` -> `/signin`; staff login returns to `/admin/orders`;
- seeded admin login -> `/admin/dashboard`, correct name/role/initials in
  sidebar and topbar, Sign out -> `/signin`;
- admin `/admin/users`: list, search, role filter, change role, deactivate /
  activate, self controls disabled; non-admin `/admin/users` -> Access denied;
- customer `/admin/orders` -> Access denied page; signed-in `/signin` ->
  redirected; guest `/my-orders` -> `/signin` -> customer login returns to
  `/my-orders`.

## Open questions
1. **Seed location**: okay to add `src/scripts/seedAdmin.js` (new folder,
   added to `AGENTS.md`) with `npm run seed:admin`?
2. **Seed behaviour**: re-running updates the admin's name/phone/password
   from env and revokes old sessions (recommended), or only create when the
   email does not exist?
3. **Admin access**: allow `admin`, `manager` and `staff` on `/admin/*`
   (recommended), or restrict the shell to `admin` + `manager`?
4. **`/my-orders`**: any signed-in user (recommended) or customers only?
5. **Wrong role**: show the Access denied page with Home + Sign out
   (recommended), or redirect home silently?
6. **Env names**: `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL`,
   `ADMIN_PHONE_NUMBER`, `ADMIN_PASSWORD` — fine as-is?
7. **User Management access**: admin only (recommended) and placed in the
   System group of the sidebar at `/admin/users`?
8. **User Management controls**: inline role Select in each row + Activate /
   Deactivate button (recommended), or separate edit modal? Should admins
   also be allowed to deactivate other admins (recommended: yes, except
   themselves)?

## Result
Implemented with the recommended defaults; the admin User Management screen and
API were included as requested.
- `npm run seed:admin` (`src/scripts/seedAdmin.js`) upserts the admin from
  `ADMIN_*` env values (bcrypt 12), revokes old sessions, prints only the email.
- `/api/v1/users` (admin only) lists users with pagination/search/filters and
  updates role/isActive (self-change blocked, deactivation revokes sessions).
- Client guards: `/admin/*` staff roles, `/admin/users` admin only,
  `/my-orders` signed in, `/signin`+`/signup` guests only; `state.from`
  honoured after login; Access denied page for wrong roles.
- Admin shell shows the real signed-in name/initials/role with Sign out;
  sidebar shows User Management only to admins.
- User Management page built with the existing design system (FilterChips,
  TableCard/Table stacked mobile rows, Pagination, Badge, Select, Modal,
  Toast, EmptyState).
- Verified: `npm test` 25/25, client lint/check:pages(17 routes)/build, seed
  command run twice, and headless Chrome flows for guest redirects, admin
  login/sign-out, role change, deactivate/reactivate, staff Access denied,
  customer Access denied and `/my-orders` return-to redirect.
