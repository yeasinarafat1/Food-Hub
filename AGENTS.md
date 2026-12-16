# AGENTS.md: Restaurant Management System

## 1. Project
- **Stack:** MongoDB, Express, React, Node.js (MERN)
- **Styling:** Tailwind CSS
- **Language:** JavaScript (ES modules)
- **Layout:** Express server at the repository root (`src/`, `test/`, `package.json`), React app in `client/`, plans in `task/`, state in `progress.md`, mockups in `design/`

## 2. Session start (always)
1. Read this file.
2. Read `progress.md`. If it does not exist, create it using the template in section 5.
3. Open any task file listed there as pending, approved or in progress.
4. Tell me in 3-5 lines: what is done, what is open, and what you suggest next.
5. If `progress.md` and the code disagree, trust the code, tell me, and fix `progress.md`.

## 3. Workflow: plan, approve, implement

**No application code is written or changed without an approved task file.**
Questions and explanations need no task file.

### Step 1: Analyze
Read the related code first. Identify requirements, affected files, data model and API changes, edge cases, security concerns and risks.

### Step 2: Write the plan
Create `task/promptN.md`, where N is the next unused number. Never overwrite an old task.

```markdown
# Task N: <title>
Status: Pending approval
Date: YYYY-MM-DD

## Request
What I asked for, in your own words.

## Analysis
Current state, important points, edge cases, risks.

## Plan
1. Small, ordered steps.

## Files
- create: path (purpose)
- modify: path (change)

## API and data changes
Endpoints, request and response shapes, schema fields. "None" if none.

## New dependencies
Name and reason. "None" if none.

## How to verify
Commands to run and behavior to check.

## Open questions
Anything you need me to decide.
```

Then **stop** and ask me to review it.

### Step 3: Approval
- Implement only after I clearly approve that task, for example "approve task 3".
- Silence, a question or partial feedback is **not** approval.
- If I request changes, edit the same file and ask again.

### Step 4: Implement
- Set status to `In progress` and follow the plan only.
- If the plan turns out to be wrong or the scope grows, stop, update the file and ask for approval again.
- Note unrelated problems you find. Do not fix them without asking.

### Step 5: Verify and record
- Run the checks listed in the task. Never claim something works if you did not run it.
- Set status to `Done`, or `Blocked` with the reason.
- Update `progress.md`.
- Commit the meaningful change to git with a clear, descriptive message (see section 8).

## 4. Express folder structure

The server package sits at the repository root and uses ES modules. The tree below is the current structure, plus the client folders that `section 6` requires once they are first needed (marked "create with"). Dot files such as `.git`, `.gitignore`, `.env` and lock files are omitted.

```text
D:\Resturant Mangement
├── src\                          # Express server
│   ├── app.js                    # app: middleware, router mounts, 404, error handler
│   ├── server.js                 # entry point: env, database connection, listen
│   ├── common\                   # framework-free shared code (AppError)
│   ├── config\                   # database.js, future env/config helpers
│   ├── controllers\              # request handling and response shaping
│   ├── middlewares\              # validate (Zod), errorHandler
│   ├── models\                   # Mongoose schemas and models
│   ├── routes\                   # routers, mounted in app.js
│   ├── scripts\                  # one-off CLI scripts (seedAdmin.js)
│   ├── services\                 # business logic, database access, hashing
│   └── validationSchema\         # Zod request schemas
├── test\                         # node --test files, one per area
├── client\                       # React app (Vite, Tailwind CSS, React Router)
│   ├── src\
│   │   ├── main.jsx              # entry: BrowserRouter + App
│   │   ├── App.jsx               # scroll restore + AppRoutes
│   │   ├── index.css             # Tailwind entry, all design tokens, motion utilities
│   │   ├── app\
│   │   │   └── router.jsx        # the only route table
│   │   ├── components\
│   │   │   ├── layout\           # AdminLayout, AdminSidebar, AdminTopbar, CustomerLayout, CustomerNavbar, CustomerFooter, AuthLayout
│   │   │   └── ui\               # primitives: Button, Card, Table, Form, Modal, Badge, Icon, Tabs, StatCard, ...
│   │   ├── data\                 # static demo content per screen
│   │   ├── lib\                  # cn and small framework-free helpers
│   │   ├── pages\                # route screens
│   │   │   ├── admin\            # dashboard and the other admin screens
│   │   │   ├── auth\             # (create with the first auth screen)
│   │   │   └── customer\         # (create with the first storefront screen)
│   │   ├── hooks\                # shared hooks (useToast)
│   │   └── services\             # API calls (create with the first API call)
│   ├── design\
│   │   └── DesignSystemPage.jsx  # reference-only design-system page (not routed, not built)
│   ├── scripts\
│   │   └── render-check.mjs      # SSR smoke test of every route (npm run check:pages)
│   ├── public\
│   ├── index.html
│   └── vite.config.js
├── design\                       # static HTML mockups, read before building UI
├── task\                         # task/promptN.md plan files
├── progress.md
├── uploads\                      # uploaded food images (gitignored), served at /uploads
├── package.json                  # server package (client has its own)
└── .env.example
```

Placement rules:

- Follow this structure exactly. Do not add, rename or move folders without approval (in particular, do not move the server into a `server/` folder).
- `routes` only map paths to controllers plus middlewares. No querying or business rules there.
- `controllers` parse the request and shape the response. No database queries or hashing.
- `services` hold business logic and Mongoose access. They throw `AppError` with the right status code.
- `validationSchema` holds one Zod schema file per domain; input is validated at the route boundary.
- `scripts` holds one-off CLI scripts run through an `npm run` script (for example `npm run seed:admin`).
- `middlewares` holds cross-cutting functions only. One central `errorHandler`.
- `models` holds one file per Mongoose model, with validation, enums, timestamps and indexes in the schema.
- `config` holds connection and environment setup. Only `server.js` starts the process.
- `common` holds small framework-free helpers shared across layers.
- `test` mirrors the server areas; the server test runner is `node --test`.
- In `client/`, API calls live only in `src/services`, shared state and side effects in `src/hooks`, shared UI in `src/components`. No `fetch` inside components.
- Screens live in `client/src/pages`, one component per route. Route wiring lives only in `client/src/app/router.jsx`.
- Reusable visual primitives live in `client/src/components/ui` with variant props. Pages compose them instead of repeating long class lists.
- Static demo content lives in `client/src/data`. Never inline a demo table or card list in a page.
- `client/design` is reference-only and is never imported by the router or the build. Live tokens stay in `src/index.css` and live primitives in `src/components/ui`; the reference page must follow them, not the other way round.
- Today auth is grouped in `controllers/index.js`, `services/index.js` and `middlewares/index.js`. Split into one file per domain (for example `auth.controller.js`, `auth.service.js`) once a second domain arrives.
- Client styling uses Tailwind utilities and the tokens declared in `client/src/index.css`. Add tokens there, not ad-hoc hex values in components.
- `npm run check:pages` in `client/` must render every route without warnings before a UI task is called done.

## 5. progress.md

Update it after every task, and whenever work stops unfinished. Keep it under about 150 lines so it stays quick to read: move old history to `progress-archive.md`.

```markdown
# Progress
Last updated: YYYY-MM-DD

## Current state
What works right now, in plain language.

## In progress
Task number, what is finished, what remains.

## Next
Agreed next items.

## Tasks
| # | Title | Status | Date |
|---|-------|--------|------|

## Decisions
- Decision and reason.

## Known issues
- Bugs, shortcuts, missing tests.

## Run
Setup and start commands, required env variable names (never values).
```

## 6. Clean code rules

### General
- Simple, readable code over clever code.
- One responsibility per function and file.
- Descriptive names. No magic numbers or strings; use constants.
- Reuse before writing something new. No dead code or leftover `console.log`.
- Comments explain why, not what.
- Use `async/await` and handle every error.

### Express
- Keep route definitions, request handling, business logic and database models separate, mapped to the folders in section 4.
- Validate all input at the boundary.
- One central error handler and one consistent response shape:
  `{ success, data }` or `{ success: false, message }`
- Correct HTTP status codes. REST-style routes under `/api/v1`.
- Paginate list endpoints.

### MongoDB (Mongoose)
- Define validation, enums, timestamps and needed indexes in the schema.
- Use transactions when several documents must change together.

### React and Tailwind
- Functional components, small and reusable. Move shared logic into hooks.
- Keep API calls in a services layer, not inside components.
- Handle loading, empty and error states.
- Tailwind utilities only unless there is a clear reason. Extract repeated UI into components.
- Mobile-first and accessible (labels, keyboard use, contrast).

## 7. Restaurant domain rules
- Never trust prices or totals from the client. The server calculates them.
- Store money as integers in the smallest unit (poisha), never floats.
- An order saves each item's name and price at the time of ordering.
- Enforce roles on the server, not only by hiding buttons.
- Allow only valid order status transitions.

## 8. Safety
- Secrets go in `.env`. Keep `.env.example` updated and never commit `.env`.
- Hash passwords. Never return or log passwords or tokens.
- Ask before deleting files or data, installing unplanned packages, or running destructive commands.
- After a meaningful change (a verified task marked `Done` or a requested edit), commit it to git with a concise, descriptive message that covers only that change.
- Keep unrelated or temporary files (such as screenshots) out of commits.
- Do not push to a remote unless I ask.

## 9. Communication
- Be direct. If my request is a bad idea, say why and suggest a better option before planning.
- Ask when a requirement is unclear. Do not invent features.
