# Task 8: Secure authentication (bcrypt + JWT sessions) and wire register/login in the client
Status: Done
Date: 2026-12-16

## Request
Build secure backend authentication with password hashing, JWT sessions, and
connect the register and login APIs to the frontend.

## Analysis

### Current state

Backend (`src/`):
- `User` model already has `passwordHash` (`select: false`), `role`
  (`customer | staff | manager | admin`) and `isActive` (default `true`).
- `auth.service.js` logic lives in `services/index.js`: `registerService`
  hashes with bcrypt (12 rounds) and creates `role: customer`;
  `loginService` compares with bcrypt and returns "Invalid email or password".
- Routes are `POST /auth/register` and `POST /auth/login` only
  (`src/routes/auth.router.js`), no tokens/sessions, no `/me`, no logout.
- Zod schemas: register requires `first_name` (min 3), `last_name` (min 3),
  `email`, `phone_number` matching `/^\+?[0-9]{7,15}$/`, `password` (min 6,
  max 72 bytes). Login requires email + password.
- `.env` exists locally; `.env.example` documents `PORT`, `MONGO_URI`,
  `NODE_ENV` only. `npm test` passes 14/14 (app + model tests, no DB).
- `test/app.test.js` calls `/auth/register` directly; `AGENTS.md` asks for
  REST routes under `/api/v1`.

Client (`client/`):
- `SignInPage.jsx` and `SignUpPage.jsx` are demo forms: on submit they only
  show a toast ("Demo only — sign-in is not connected to the server yet.").
- Sign-up asks a single "Full Name" field, while the backend expects
  `first_name` + `last_name`. Phone placeholder is formatted
  `+1 (555) 234-8910`, which the backend regex rejects. Client asks password
  min 8 and has a "Keep me signed in for 30 days" checkbox on sign-in.
- No `services/` or auth hooks yet; `src/app/router.jsx` has no route guards;
  `CustomerNavbar` always shows "Sign in"; `AdminSidebar`/`AdminTopbar` show a
  hardcoded "Daniel Mercer".
- `vite.config.js` has no dev proxy; client and server are separate origins
  (`5173` / `5001`), which makes httpOnly cookies awkward without a proxy.
- `admin` routes are open — any visitor can open `/admin/*`.

### Security design

1. **Password hashing**: keep bcrypt cost 12 (`services` uses it today).
   `passwordHash` stays `select: false`, is never returned or logged.
   Register enforces min 8 characters (matches UI) and max 72 bytes.
2. **JWT session (access + refresh)**:
   - **Access token**: JWT signed with `JWT_ACCESS_SECRET`, payload
     `{ sub: userId, role }`, 15-minute expiry, returned in the JSON response
     and kept in memory in the React app (not localStorage).
   - **Refresh session**: opaque random token (32 bytes hex), stored hashed
     (SHA-256) in a new `Session` collection with `user`, `tokenHash`,
     `expiresAt`, `revokedAt`, `userAgent`, `ipAddress`, timestamps.
     Sent only as an `httpOnly`, `SameSite=Lax`, `Secure` (production) cookie
     scoped to `/api/v1/auth`.
   - On refresh: look up by hash, reject missing/expired/revoked, rotate the
     token (new random token + new hash on the same session), return a new
     access token + user. Logout revokes the session and clears the cookie.
   - "Keep me signed in" checked -> 30-day refresh; unchecked -> 1-day
     refresh and a session cookie (no maxAge).
3. **Auth middleware**:
   - `authenticate`: reads `Authorization: Bearer <jwt>`, verifies signature
     and expiry, loads the user from DB (so role changes and deactivation take
     effect immediately), rejects inactive users, sets `req.user`.
   - `authorize(...roles)`: denies users whose role is not allowed (403).
4. **Route hardening**:
   - Move auth routes to `/api/v1/auth` (AGENTS REST rule):
     `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`,
     `GET /me`.
   - Rate limit `/login` and `/register` (e.g. 10 requests / 15 min per IP)
     with `express-rate-limit`.
   - Generic login error (no email enumeration); register conflict stays 409.
   - Cookies parsed with `cookie-parser`; Vite proxies `/api` to the server in
     dev so cookies are same-origin (`localhost:5173`).
   - `JWT_ACCESS_SECRET` is read from env (no insecure fallback); local `.env`
     gets a generated value, `.env.example` documents the variable names.

### Client wiring

- `client/src/services/api.js`: fetch wrapper for `/api/v1` with
  `credentials: 'include'`, JSON handling, `Authorization: Bearer` header when
  a token is provided, and consistent `ApiError` (message + field errors).
- `client/src/services/auth.js`: `register`, `login`, `refresh`, `logout`,
  `getMe`.
- `client/src/hooks/AuthProvider.jsx` + `useAuth.js`: holds `user`,
  `accessToken` and `status`; on mount silently calls `refresh()` (restores
  session after reload); exposes `login`, `register`, `logout`.
  Wrap the app in `App.jsx` (works with SSR `check:pages`).
- `SignInPage`: real submit via `login`, disabled button while submitting,
  inline server error, `remember` checkbox mapped to refresh lifetime, on
  success redirect staff roles to `/admin/dashboard` and customers to `/`.
- `SignUpPage`: split "Full Name" into First name + Last name fields (matches
  backend validation), normalize phone (strip spaces/dashes/brackets) before
  sending, password min 8, real `register` call with error display and
  loading state, auto-login then redirect.
- `CustomerNavbar`: show Sign in when guest; show the user's initials/name and
  a Sign out action when signed in.
- `vite.config.js`: dev proxy `/api` -> `http://localhost:5001`.
- Keep Google sign-in and Forgot password as demo stubs (not in scope).

### Not in scope (suggested next task)
- Protecting `/admin/*` and `/my-orders` routes with role-based guards
  (redirect guests to `/signin`, show 403 for wrong role). The auth provider
  and `useAuth` will be ready for it.
- Password reset, email verification, Google OAuth.

## Plan
1. Backend config + dependencies:
   - Install `jsonwebtoken`, `cookie-parser`, `express-rate-limit`.
   - Add `src/config/auth.js`: `JWT_ACCESS_SECRET` (required), access TTL
     (default `15m`), refresh TTLs (30 days remembered / 1 day session),
     cookie name/options, `isProduction` from `NODE_ENV`.
   - Update `.env.example` and local `.env` with a generated secret.
2. Add `src/models/Session.js`: `user` ref, `tokenHash` (unique, indexed),
   `expiresAt` (TTL index), `revokedAt`, `userAgent`, `ipAddress`,
   timestamps, `versionKey: false`.
3. Split auth code into domain files (AGENTS rule) and add token helpers:
   - `src/common/token.js`: `signAccessToken`, `verifyAccessToken`,
     `createRefreshToken`, `hashRefreshToken`.
   - `src/services/auth.service.js`: `registerUser`, `loginUser`,
     `refreshSession`, `logoutSession`, `getCurrentUser`; hashing, session
     issue/rotation/revocation, `isActive` checks, `toPublicUser` in one place.
   - `src/controllers/auth.controller.js`: response shaping and cookie
     set/clear (`httpOnly`, `sameSite`, `secure`, `path=/api/v1/auth`).
   - Delete replaced `src/controllers/index.js` and `src/services/index.js`
     (only auth used them).
   - `src/middlewares/auth.js`: `authenticate`, `authorize(...roles)`.
4. Update `src/validationSchema/auth.schema.js`:
   - Register: `first_name`, `last_name` (3-50), email, phone (normalize
     spaces/dashes/brackets to `+?digits` then validate 7-15 digits),
     password min 8 / max 72 bytes.
   - Login: email + non-empty password (max 72 bytes).
5. Update `src/routes/auth.router.js` with
   `/register`, `/login`, `/refresh`, `/logout`, `/me` plus rate limiter on
   register/login; mount at `/api/v1/auth` in `src/app.js`; add
   `cookie-parser` middleware; keep CORS config compatible with cookies.
6. Backend tests:
   - Update `test/app.test.js` route prefix to `/api/v1/auth/register`.
   - Add `test/auth.test.js`: validation/middleware unit checks plus an
     integration flow against local MongoDB test DB `foodhub_test` with a
     separate connection closed after: register, duplicate email 409, wrong
     password 401, login sets httpOnly refresh cookie, `/me` with/without
     token, refresh rotation, logout revokes, deactivated user blocked.
7. Client:
   - Create `src/services/api.js`, `src/services/auth.js`,
     `src/hooks/AuthProvider.jsx`, `src/hooks/useAuth.js`.
   - Wrap app in `AuthProvider` (`App.jsx` or `main.jsx`).
   - Update `SignInPage.jsx`, `SignUpPage.jsx` (two name fields, phone
     normalization, loading/error states, redirects).
   - Update `CustomerNavbar.jsx` to show signed-in user + Sign out.
   - Add Vite `/api` dev proxy in `vite.config.js`.
8. Verify end to end in a browser with server + client running: register a
   test user, reload (session restored), sign out, sign in, wrong password
   shows error, admin/staff redirect works; run client `lint`, `build`,
   `check:pages`; run server `npm test`.
9. Set task status `Done`, update `progress.md`, commit.

## Files
- create: `src/config/auth.js`
- create: `src/models/Session.js`
- create: `src/common/token.js`
- create: `src/services/auth.service.js`
- create: `src/controllers/auth.controller.js`
- create: `src/middlewares/auth.js`
- modify: `src/routes/auth.router.js`, `src/app.js`, `src/validationSchema/auth.schema.js`
- delete: `src/controllers/index.js`, `src/services/index.js`
- modify: `.env.example`, local `.env` (secret, gitignored)
- modify: `test/app.test.js`
- create: `test/auth.test.js`
- create: `client/src/services/api.js`, `client/src/services/auth.js`
- create: `client/src/hooks/AuthProvider.jsx`, `client/src/hooks/useAuth.js`
- modify: `client/vite.config.js`, `client/src/App.jsx`
- modify: `client/src/pages/auth/SignInPage.jsx`, `SignUpPage.jsx`
- modify: `client/src/components/layout/CustomerNavbar.jsx`
- modify: `progress.md`, `task/prompt8.md`

## API and data changes
- Auth routes move from `/auth/*` to `/api/v1/auth/*` (breaking change;
  client updated in the same task):
  - `POST /api/v1/auth/register` `{ first_name, last_name, email, phone_number, password }`
    -> 201 `{ success, message, data: { user, accessToken } }` + refresh cookie
  - `POST /api/v1/auth/login` `{ email, password, remember? }`
    -> 200 `{ success, message, data: { user, accessToken } }` + refresh cookie
  - `POST /api/v1/auth/refresh` (cookie only) -> 200 `{ success, data: { user, accessToken } }`
  - `POST /api/v1/auth/logout` (cookie) -> 200 `{ success, message }`, clears cookie
  - `GET /api/v1/auth/me` (Bearer) -> 200 `{ success, data: { user } }`
  - `user` shape: `{ id, first_name, last_name, email, phone_number, role }` (never passwordHash)
- New collection: `sessions`.

## New dependencies
- `jsonwebtoken` — sign and verify access JWTs.
- `cookie-parser` — parse the refresh cookie.
- `express-rate-limit` — throttle login/register attempts.

## How to verify
```bash
npm test                # server tests (incl. auth flow against local MongoDB foodhub_test)
cd client
npm run lint
npm run build
npm run check:pages
```
Browser check with `npm run dev` (server) and `npm run dev` (client):
- `/signup` creates a user, auto signs in and redirects; duplicate email shows
  the server error.
- `/signin` works for that user, persists after reload via refresh cookie,
  wrong password shows "Invalid email or password", Sign out clears the
  session and the navbar returns to "Sign in".
- Refresh cookie is `HttpOnly` and not readable from `document.cookie`.
- No tokens/passwords in `localStorage` or console output.

## Open questions
1. **API prefix**: move auth to `/api/v1/auth` and remove `/auth` (recommended,
   matches `AGENTS.md`), or keep `/auth` as an alias during the transition?
2. **Session strategy**: access JWT in memory (15 min) + hashed refresh token
   in DB with httpOnly cookie rotation (recommended), or both access and
   refresh in httpOnly cookies?
3. **Sign-up name**: split into First name + Last name fields (recommended) or
   keep one "Full Name" field and split it on the client?
4. **Rate limit**: okay to add `express-rate-limit` for login/register
   (recommended for a "secure" auth)?
5. **Route guards**: include protecting `/admin/*` and `/my-orders` in this
   task, or handle it in the next task (recommended: next task; this task
   only adds redirect after login + sign out)?

## Result
Approved with the recommended defaults; role-based route guards were
deferred to the next task as requested.
- Auth moved to `/api/v1/auth` with register, login, refresh, logout and me.
- bcrypt (12 rounds), 15-min access JWT in memory, hashed refresh sessions in
  `src/models/Session.js` behind an httpOnly cookie with rotation/revocation.
- `authenticate` and `authorize` middleware added; rate limiting on
  register/login; `JWT_ACCESS_SECRET` required from env (documented in
  `.env.example`).
- Client: `services/api.js`, `services/auth.js`, `AuthProvider`/`useAuth`,
  wired Sign In/Sign Up forms with loading/error states and role redirect,
  navbar user + Sign out, Vite `/api` proxy.
- Verified: `npm test` 20/20 (incl. auth integration on `foodhub_auth_test`),
  client lint/build/check:pages, and a headless Chrome run covering signup,
  reload session restore, HttpOnly cookie invisibility, sign out, wrong
  password error, login, duplicate-email error and admin redirect.
