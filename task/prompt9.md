# Task 9: Role-based access, signed-in admin identity, and first-admin seed command
Status: Pending approval
Date: 2026-12-16

## Request
Work on roles: protect the app routes by role, use the signed-in user in the
admin shell instead of the mock identity, and add a way to seed the first
admin from credentials kept in `.env` with one command.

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

**2. Backend role enforcement**
- Keep `authorize(...roles)` as the guard for role-restricted endpoints and
  add tests proving: missing user -> 401, wrong role -> 403, allowed role ->
  passes. No admin CRUD endpoints exist yet, so no route change beyond tests
  and documenting the pattern.
- Seed script must never be importable as a side effect (only runs when
  executed directly, exports a `seedAdmin` helper for tests/reuse if useful).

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

**5. Verification script**
- `client/scripts/render-check.mjs`: provide an explicit `AuthContext` state
  per route (admin user for `/admin/*`, customer for `/my-orders`, guest for
  public/auth pages) so every route still SSR-renders its expected text.

## Plan
1. Update `.env.example` with the `ADMIN_*` keys and add generated values to
   local `.env` (gitignored).
2. Add `src/scripts/seedAdmin.js` and the `seed:admin` npm script; update
   `AGENTS.md` section 4 to include `src/scripts/`.
3. Add backend middleware tests for `authorize(...roles)` in
   `test/auth.test.js` (or a small `test/authorize.test.js`).
4. Create `client/src/app/RouteGuards.jsx` (`RequireAuth`, `RequireRole`,
   `GuestOnly`) and `client/src/pages/AccessDeniedPage.jsx`.
5. Wrap routes in `client/src/app/router.jsx`; update SignInPage/SignUpPage
   to honour `state.from` with role checking.
6. Replace hardcoded admin identity in `AdminSidebar.jsx` and
   `AdminTopbar.jsx` with `useAuth()` user + Sign out action.
7. Update `client/scripts/render-check.mjs` to seed the auth context per
   route.
8. Verify:
   - `npm run seed:admin` creates the admin; re-running updates it without
     duplicating; wrong/missing env fails cleanly.
   - Login with the seeded admin lands on `/admin/dashboard` with the real
     name/role in the shell; Sign out returns to `/signin`.
   - Guest on `/admin/orders` or `/my-orders` is sent to `/signin`; customer
     on `/admin/orders` sees the Access denied page; staff returns to
     `/admin/orders` after login; signed-in user on `/signin` is redirected.
   - `npm test`, client `lint`, `build`, `check:pages` pass; headless Chrome
     pass with no console errors.
9. Set task status `Done`, update `progress.md`, commit.

## Files
- modify: `.env.example`, local `.env` (gitignored)
- modify: `package.json` (add `seed:admin` script)
- create: `src/scripts/seedAdmin.js`
- modify: `AGENTS.md` (section 4 tree: `src/scripts/`)
- modify: `test/auth.test.js` (authorize middleware tests)
- create: `client/src/app/RouteGuards.jsx`
- create: `client/src/pages/AccessDeniedPage.jsx`
- modify: `client/src/app/router.jsx`
- modify: `client/src/pages/auth/SignInPage.jsx`, `SignUpPage.jsx`
- modify: `client/src/components/layout/AdminSidebar.jsx`, `AdminTopbar.jsx`
- modify: `client/scripts/render-check.mjs`
- modify: `progress.md`, `task/prompt9.md`

## API and data changes
- No new endpoints. `authorize(...roles)` is now tested and ready for admin
  routes; `users` collection gets the seeded first admin
  (`role: 'admin'`).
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
