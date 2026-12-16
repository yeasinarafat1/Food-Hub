# Task 3: UI foundation — design tokens, shared components, layouts, full routing

Status: Done
Date: 2026-12-16

## Request

Build a sustainable UI system from `design.md` and the 15 mockups in `design/`: reusable components, a clean folder structure, and React Router covering every screen. Data is out of scope — screens use static demo content.

This is a three-phase plan. Task 3 is the foundation, task 4 the admin screens, task 5 the customer storefront, auth pages and 404. Each phase leaves a running app.

## Analysis

The mockups:

- 15 files, ~7,200 lines of Tailwind-CDN HTML with a shared token config, Inter + Source Code Pro and Material Symbols Outlined icons.
- **Admin (10 pages)** all share one sidebar (identical nav on every page: Dashboard, Orders, Food Menu, Categories, Tables & Reservations, Customers, Staff, Payments & Expenses, Reports & Analytics, Settings) plus the sticky topbar, so the shell is one set of components.
- **Customer (3 pages)**: sticky transparent navbar over the hero, footer, and page-level sections.
- **Auth (2 pages)**: split screen with a deep-green brand panel and a centred form.
- **404**: full-page illustration-style layout with a way back.
- Component markers in the HTML name the canonical primitives: `button-primary`, `button-secondary`, `button-icon`, `button-with-icon`, `badge-numeric`, `badge-status`, `badge-success`, `badge-warning`, `card-elevated`, `card-action`, `card-interactive`, `table-standard`, `table-interactive`, `table-selectable`.

What the client has today: tokens for colours, radii, fonts and one shadow, a single `App.jsx` placeholder, no router, no components, no pages.

Gaps to close before any screen can be built honestly:

1. The mockups use `text-headline-lg`, `font-label`, `transition-duration-state-change` etc. These utilities do not exist yet; `design.md` defines 15 text styles and 3 motion presets that must become Tailwind v4 theme tokens.
2. No icon system. The mockups depend on Material Symbols Outlined.
3. No shell, no route table, no page structure.

Design decisions:

- Tailwind v4 `@theme` stays the single source of styling truth; no `tailwind.config.js`, no CSS files per component. Repeated UI becomes a component, never a shared CSS class.
- `client/src` grows to `app/` (router), `components/{layout,ui}`, `pages/{admin,auth,customer}`, `data/` (static demo content), `lib/` (tiny helpers). These folders are new, so `AGENTS.md` section 4 is updated in the same task.
- Routing is flat and explicit (`/admin/dashboard`, `/menu`, `/signin`, …) with `/` as the customer home and `/admin` as the admin entry, which also settles the earlier open question about the root route.
- No state library and no data layer yet. Local `useState` for drawer, modals and tabs only.
- Only `react-router-dom` is added. `cn` stays a 5-line helper instead of `clsx` + `tailwind-merge`.
- Desktop sidebar collapse stays out of scope (mobile drawer is in).

Risks: 15 screens against 7,200 lines of mockup is easy to get visually wrong; the dashboard is built first as the reference screen so tokens and primitives can be reviewed before they are repeated 14 times. Long class lists are also a maintenance risk, which is exactly why every repeated block becomes a component with variant props.

## Plan

1. **Tokens.** Replace the partial `@theme` block in `client/src/index.css` with the full `design.md` set: all colours (including `on-success`, `on-warning`, `on-error`, `on-info`), all 15 text styles with their line heights and letter spacing, radii, `shadow-card`, and the three motion presets. Add the Material Symbols link to `client/index.html`.
2. **Helpers.** `lib/cn.js` (join class names), `components/ui/Icon.jsx` (Material Symbols wrapper with `size` and `aria-hidden`).
3. **Primitives** in `components/ui/`: `Button` (primary, secondary, ghost, danger, icon, with-icon; sm/md), `Badge` (numeric, dot, status tones), `Card` (elevated, interactive, action), `Table` (standard, interactive, selectable), `Modal` (Escape, backdrop, focus return, sizes), `Field` + `Input`, `Select`, `Textarea`, `Checkbox`, `Switch`, `Tabs`, `Avatar`, `Progress`, `Pagination`, `SearchField`, `PageHeader`, `StatCard`, `EmptyState`.
4. **Admin shell.** `AdminLayout` + `AdminSidebar` (grouped nav from the mockups, `NavLink` active pill, orders badge, profile footer, mobile drawer with backdrop, Escape and close-on-navigate) + `AdminTopbar` (search, notifications, profile).
5. **Customer shell.** `CustomerLayout` + `CustomerNavbar` (Home, Menu, My Orders, Sign in, cart) + `CustomerFooter`.
6. **Auth shell.** `AuthLayout` (brand panel + form column).
7. **Router.** `app/router.jsx` with every route below, plus `NotFoundPage`. Non-dashboard admin pages are stubs in this task (page header + "screen in progress") so no link is dead.
8. **Reference screen.** Build `DashboardPage` fully from `design/Admin_Dashboard.html` with static demo content in `data/dashboard.js`: 4 KPI cards, revenue chart (accessible inline SVG), order status breakdown, recent orders table, popular dishes, low stock alerts.
9. **Docs.** Update `AGENTS.md` section 4 with the new client folders and their rules.
10. **Verify** and record: `npm run lint`, `npm run build`, dev-server 200 on every route, browser check.

### Route map

| Path | Screen | Phase |
|------|--------|-------|
| `/` | Design system showcase (storefront takes `/` in task 5, then this moves to `/design-system`) | 3 |
| `/menu` | Menu & checkout | 5 |
| `/my-orders` | Orders & reservations | 5 |
| `/signin`, `/signup` | Auth | 5 |
| `/admin` | Redirect to `/admin/dashboard` | 3 |
| `/admin/dashboard` | Dashboard | 3 |
| `/admin/orders` | Orders | 4 |
| `/admin/menu` | Food menu | 4 |
| `/admin/categories` | Categories | 4 |
| `/admin/tables` | Tables & reservations | 4 |
| `/admin/customers` | Customers | 4 |
| `/admin/staff` | Staff | 4 |
| `/admin/payments` | Payments & expenses | 4 |
| `/admin/reports` | Reports & analytics | 4 |
| `/admin/settings` | Settings | 4 |
| `*` | 404 | 3 |

## Files

- modify: `client/src/index.css` (full token set)
- modify: `client/index.html` (Material Symbols)
- modify: `client/src/main.jsx` (BrowserRouter)
- modify: `client/src/App.jsx` (route table host)
- modify: `client/package.json` (`react-router-dom`)
- modify: `AGENTS.md` (client folders in section 4)
- create: `client/src/app/router.jsx`
- create: `client/src/lib/cn.js`
- create: `client/src/components/ui/{Icon,Button,Badge,Card,Table,Modal,Field,Input,Select,Textarea,Checkbox,Switch,Tabs,Avatar,Progress,Pagination,SearchField,PageHeader,StatCard,EmptyState}.jsx`
- create: `client/src/components/layout/{AdminLayout,AdminSidebar,AdminTopbar,CustomerLayout,CustomerNavbar,CustomerFooter,AuthLayout}.jsx`
- create: `client/src/pages/admin/DashboardPage.jsx`
- create: `client/src/pages/admin/ScreenPlaceholder.jsx` (added as a temporary route target for phase-4 screens)
- create: `client/src/pages/NotFoundPage.jsx`
- create: `client/src/data/dashboard.js`

## API and data changes

None. No server code, no endpoints, no `fetch`. Demo content lives in `client/src/data/` and is clearly labelled as demo in the UI where it could be mistaken for real figures.

## New dependencies

- `react-router-dom` — routing for 16 routes and the shared shells.

## How to verify

```powershell
cd client
npm run lint
npm run build
npm run dev
# /admin/dashboard renders KPI cards, chart, tables with the FoodHub tokens
# first tab stop is a skip link; nav links show a visible focus ring
# < 1024px: drawer opens from the menu button, closes on Escape, backdrop and navigation
# /admin/orders (phase-4 stub) and /does-not-exist render without errors
# / redirects? (phase 5) — /admin redirects to /admin/dashboard now
```

Visual check in a real browser is yours; I will report exactly what I ran.

## Open questions

1. **Resolved:** `/` hosts the design-system showcase so tokens and components can be verified in the browser. The customer home moves to `/` in task 5 and this page moves to `/design-system`.
2. **Resolved:** `/admin` is the staff entry; task 5 makes `/` the public storefront.
3. **Deferred to task 4:** Settings stays stacked sections for now.
4. No answer needed: `react-router-dom` was approved by the "ok implement task 3" instruction.

## Result

- `client/src/index.css` now carries the full `design.md` token set: brand, surfaces, text, semantic colours, 15 text styles with line height, letter spacing and weight, radii, `shadow-card`, and the `motion-state` / `motion-enter` / `motion-exit` utilities. A `rounded-base` utility keeps the 10px control radius because Tailwind's bare `rounded` is 4px.
- Primitives in `components/ui/`: `Button`, `IconButton`, `Badge` + `BadgeNumeric`, `Brand`, `Card` + `CardHeader`, `Table` family, `Field` + `Input`/`Select`/`Textarea`/`Checkbox`/`Switch` (one `Form.jsx`), `Modal`, `Tabs`/`Avatar`/`Progress`/`Pagination` (one `Tabs.jsx`), `PageHeader`/`SearchField` (one file), `StatCard`/`EmptyState`, `Icon`. The plan listed more files; related primitives were grouped per file to avoid one-component files.
- Layouts: `AdminLayout` (skip link, mobile drawer with backdrop/Escape/close-on-navigate, sticky topbar, 1440px content), `AdminSidebar` (grouped nav, active pill, order badge, profile footer), `AdminTopbar`, `CustomerLayout` + `CustomerNavbar` (mobile menu) + `CustomerFooter`, `AuthLayout` (brand panel + form column).
- Routing: `app/router.jsx` covers `/`, `/admin` and all ten admin routes, `/menu`, `/my-orders`, `/signin`, `/signup`, and a catch-all 404. Non-dashboard screens render `ScreenPlaceholder` so no link is dead.
- `DashboardPage` is fully built from the mockup with `data/dashboard.js`: 4 KPI cards, accessible revenue SVG chart, conic-gradient order status donut with legend, recent orders table, popular dishes, low stock alerts, working date-range select.
- `DesignSystemPage` at `/` documents colours, typography, radii, elevation, motion, buttons, badges, cards, forms, tables, pagination, stat cards, empty state, a working modal and the icon set, with links into all three shells.
- `client/scripts/render-check.mjs` (`npm run check:pages`) server-renders eight routes and fails on missing content or React warnings.
- Verified: `npm run lint` clean, `npm run build` ok (36 kB CSS), `npm run check:pages` 8/8 routes, dev server returns 200 on `/`, `/admin/dashboard`, `/admin/orders`, `/menu`, `/signin` and an unknown path.
- Not verified in a real browser; that visual check is yours.

