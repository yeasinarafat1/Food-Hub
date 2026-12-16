# Task 1: Clone the server repo, run the Express baseline, scaffold the Vite React app

Status: Done
Date: 2026-12-16

## Request

Clone `https://github.com/romman-hossen/restaurant_management_server.git` into this workspace, get the basic Express server running, and create a React app with Vite in `/client`.

## Analysis

Current state of the workspace:

- `D:\Resturant Mangement` contains only `AGENTS.md`, `design.md` and `design/` (17 static HTML mockups). It is **not** a git repo yet. There is no `progress.md` and no `task/` folder.
- The repo to clone is a small Express 5 / Mongoose 9 / Zod 4 server (`"type": "module"`) with an auth module already in place:
  - `src/app.js` (app + `/auth` router + 404 + error handler)
  - `src/server.js` (dotenv, DB connect, listen on `PORT` or 5001)
  - `src/config/database.js`, `src/common/index.js` (`AppError`), `src/middlewares/index.js` (`validate`, `errorHandler`)
  - `src/models/User.js`, `src/routes/auth.router.js`, `src/controllers/index.js`, `src/services/index.js`, `src/validationSchema/auth.schema.js`
  - `test/app.test.js` using `node --test` (health route, 404, validation rejection — no DB needed)
  - Scripts: `start`, `dev` (`node --watch`), `test`
- So "set up a basic Express server" is mostly **clone + install + env + verify**. I will not rewrite the existing server code in this task.
- A local **MongoDB service is already running** on this machine, so the server can boot against `mongodb://127.0.0.1:27017/foodhub`.
- Node 22.19.0 / npm 10.9.3 are installed. Vite 7 requires Node 20.19+ or 22.12+, so that is fine.

Points that matter:

1. **Clone target.** The workspace root is non-empty, so `git clone <url> .` is rejected by git. I will clone into a temp folder and move everything (including `.git`) into the root, leaving `AGENTS.md`, `design.md`, `design/`, `task/` and `progress.md` untouched. The result is the user's own repo as the workspace repo.
2. **Layout.** Agreed with the user: the server repo stays at the workspace root (the repo has no `server/` folder) and React goes in `/client` as `AGENTS.md` describes. `AGENTS.md` is therefore not edited in this task.
3. **Secrets.** `.env` is already gitignored by the repo. I will add `.env` (local values only, no secrets) plus a committed `.env.example`.
4. **Vite package name.** Vite derives `package.json` `name` from the folder; I will set `name` to `foodhub-client` after scaffolding so it stays consistent.
5. **Scope guard.** No feature UI, no routing, no API calls, no auth wiring in this task. Only the baseline scaffold plus Tailwind so later UI work has the design tokens available.

Risks: `npm install` needs network access; port 5001 (server) and 5173 (Vite) must be free; the server will not boot without `MONGO_URI`.

## Plan

1. Create `task/` and `progress.md` with the current, honest state.
2. Clone the repo with `git clone --depth 1` into `%TEMP%`, then move its contents including `.git` into `D:\Resturant Mangement`.
3. Add `.env.example` (`PORT`, `MONGO_URI`, `NODE_ENV`) and a local `.env` with `PORT=5001` and `MONGO_URI=mongodb://127.0.0.1:27017/foodhub`. Confirm `.env` is still ignored by git.
4. `npm install` in the root, then `npm test` to confirm the baseline still passes.
5. Start the server once, check `GET /` returns the health JSON, `GET /not-found` returns the 404 shape, then stop it.
6. Scaffold the frontend: `npm create vite@latest client -- --template react`, fix the package name, `npm install` inside `client`.
7. Add Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`) and wire the plugin in `vite.config.js`; put the FoodHub colour and font tokens from `design.md` into `src/index.css`.
8. Replace the Vite demo screen with a minimal FoodHub placeholder that proves Tailwind and the tokens work.
9. Verify: `npm test` (server), health route via HTTP, `npm run build` and `npm run dev` (frontend).
10. Set the task status to `Done` and update `progress.md`.

## Files

- create: `progress.md` (project state)
- create: `task/prompt1.md` (this plan)
- create (from the clone): `.git/`, `package.json`, `package-lock.json`, `.gitignore`, `src/**`, `test/**`
- create: `node_modules/` (server, gitignored)
- create: `.env` (local dev values, gitignored), `.env.example` (documented variable names)
- create: `client/` (Vite scaffold: `index.html`, `package.json`, `vite.config.js`, `eslint.config.js`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `public/`)
- modify: `client/package.json` (`name`: `foodhub-client`)
- modify: `client/src/index.css` (Tailwind import + FoodHub tokens)
- modify: `client/src/App.jsx` (minimal placeholder screen)
- modify: `client/index.html` (title `FoodHub`)

## API and data changes

None to the server. Existing endpoints stay as they are:

- `GET /` → `{ success: true, message: "hello world" }`
- `POST /auth/register` → `{ success, message, data }` (201)
- `POST /auth/login` → `{ success, message, data }` (200)
- unknown route → `{ success: false, message: "Route not found" }` (404)

The frontend makes no API calls in this task.

## New dependencies

Server: nothing new is chosen; `express`, `mongoose`, `zod`, `bcrypt`, `cors`, `dotenv` come from the cloned `package.json`.

Frontend: `react`, `react-dom`, `vite`, `@vitejs/plugin-react` and the Vite ESLint defaults (from the template), plus `tailwindcss` and `@tailwindcss/vite` so `AGENTS.md`'s Tailwind requirement is met.

## How to verify

```powershell
# server
npm test                      # node --test: health, 404, validation tests pass
npm run dev                   # starts on PORT=5001, connects to local MongoDB
curl http://localhost:5001/   # {"success":true,"message":"hello world"}
curl http://localhost:5001/not-found   # 404 {"success":false,"message":"Route not found"}

# frontend
cd client
npm run build                 # production build succeeds
npm run dev                   # http://localhost:5173 renders the placeholder with the forest-green theme
```

## Open questions

1. **Resolved:** server repo at the workspace root; React app in `client/`.
2. **Still open:** `AGENTS.md` section 4 (Express folder structure) is empty. The cloned repo uses `common/`, `config/`, `controllers/`, `middlewares/`, `models/`, `routes/`, `services/`, `validationSchema/`. May I record that structure there in a later task (docs only, no code change)?
3. **Still open:** permission to keep a local `.env` with `MONGO_URI=mongodb://127.0.0.1:27017/foodhub` (gitignored, used only to verify the server boots).

## Result

- Cloned `main` (`018ccc3`) into the workspace root; `AGENTS.md`, `design.md`, `design/`, `task/` and `progress.md` were kept. `.env` stays ignored.
- `npm install` in the root (90 packages) and `npm test`: 3/3 pass.
- Server booted with `node src/server.js`: `Mongodb connected successfully!!`, `GET /` → `{"success":true,"message":"hello world"}`, `GET /not-found` → 404.
- Scaffolded with `create-vite 9.4.1`: Vite 8.4.4, React 19.3, `oxlint`. `client/package.json` name is `foodhub-client`.
- Added `tailwindcss` + `@tailwindcss/vite` 4.3.5 as dev dependencies, enabled the plugin in `client/vite.config.js`, moved the `design.md` tokens into `client/src/index.css`, and replaced the demo screen in `client/src/App.jsx`.
- `index.html`: title `FoodHub`, Inter + Source Code Pro fonts, description meta.
- Removed unused template boilerplate created during this task: `client/src/App.css`, `client/src/assets/` (`hero.png`, `react.svg`, `vite.svg`), `client/public/icons.svg`.
- `npm run build` (dist 11.14 kB CSS) and `npm run lint` (no findings) pass; dev server returns 200 with title `FoodHub`.
- Note: the current Vite template ships `oxlint` instead of ESLint, and Tailwind v4 uses no `tailwind.config.js`.

