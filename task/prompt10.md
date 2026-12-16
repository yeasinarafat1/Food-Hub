# Task 10: Category management (backend API + admin Categories screen)
Status: Done
Date: 2026-12-16

## Request
First build the category feature on its own: backend category API and the
admin Categories screen wired to it (add category, hide/activate, delete
empty category). The food menu with image upload will be the next task and
will use these categories.

## Analysis

- Model exists: `Category` (`name` unique 2-60, `description` max 200,
  `icon` default `restaurant_menu`, `isActive` default true, `sortOrder`
  default 0) and `FoodItem` references it via `category` ObjectId.
- No category routes/services/controllers/validation exist yet. Existing
  patterns to follow: `src/routes/auth.router.js`, `user.router.js`,
  `src/middlewares/index.js` (`validate`, `validateQuery`, `errorHandler`),
  `src/middlewares/auth.js` (`authenticate`, `authorize`), and the
  `ApiError`/`{ success, data | message }` response shape.
- Role rules in `ROLES.md`: restaurant management reads for
  `staff`, `manager`, `admin`; writes for `manager`, `admin`.
- Client `CategoriesPage.jsx` uses demo `data/categories.js` (static rows,
  local add/toggle only, no API). `client/src/services/` has `api.js`,
  `auth.js`, `user.js`; client has `useAuth` access token and `TableCard` /
  `Table` stacked mobile rows, `Pagination`, `Modal`, `Toast`, `FilterChips`.
- `render-check.mjs` expects demo category text ("Burgers", "Active") on
  `/admin/categories`; once the page loads from the API the SSR output shows
  the heading + loading state instead, so expectations must be updated.
- The next task (food menu) needs a public active-category list and a
  staff-only full list for the dish form/filter, so both are part of this API.

## Plan

### Backend
1. `src/validationSchema/category.schema.js`:
   - `createCategorySchema`: `name` (trim, 2-60, required),
     `description` (trim, max 200, default `""`), `icon` (trim, default
     `"restaurant_menu"`), `isActive` (boolean, default `true`),
     `sortOrder` (coerced integer, min 0, default `0`).
   - `updateCategorySchema`: same fields optional, at least one required.
   - `listCategoriesQuerySchema`: `page` (coerced int >= 1, default 1),
     `limit` (coerced int 1-100, default 50), `search` (trim, max 100,
     optional), `isActive` (`"true" | "false"` optional).
2. `src/services/category.service.js`:
   - Public shape `{ id, name, description, icon, isActive, sortOrder,
     itemCount }` (`itemCount` from a single `FoodItem.aggregate` group by
     category, not stored).
   - `listActiveCategories({ page, limit, search })`: `isActive: true` only,
     sorted by `sortOrder` then `name`, paginated.
   - `listAllCategories({ page, limit, search, isActive })`: staff list,
     sorted by `sortOrder` then `name`, paginated.
   - `createCategory(data)`: handles duplicate name (Mongo 11000 -> 409
     "A category with this name already exists").
   - `updateCategory(id, changes)`: 404 for bad/unknown id, duplicate name ->
     409, returns updated category with `itemCount`.
   - `deleteCategory(id)`: 404 for unknown id; 400 when
     `FoodItem.countDocuments({ category: id }) > 0`
     ("Cannot delete a category that still has menu items").
3. `src/controllers/category.controller.js` + `src/routes/category.router.js`:
   - `GET /api/v1/categories` - public, active only, paginated/filtered.
   - `GET /api/v1/categories/manage` - `authenticate` +
     `authorize("staff", "manager", "admin")`, all categories.
   - `POST /api/v1/categories` - `authorize("manager", "admin")`.
   - `PATCH /api/v1/categories/:id` - `authorize("manager", "admin")`.
   - `DELETE /api/v1/categories/:id` - `authorize("manager", "admin")`.
   - Mount at `/api/v1/categories` in `src/app.js`.
4. Tests `test/categories.test.js` (integration, local test DB
   `foodhub_categories_test`, cleaned up after):
   - 401 unauthenticated on manage/write; 403 for customer on manage;
     200 for staff on `/manage`; 403 for staff on POST/PATCH/DELETE.
   - Admin/manager create, duplicate name 409, validation 400.
   - Public list returns only active categories sorted by sortOrder/name and
     computes `itemCount` from FoodItem docs (create FoodItem docs directly).
   - PATCH toggles `isActive` and updates fields; unknown/invalid id 404.
   - DELETE blocked (400) while a FoodItem references it, succeeds after the
     item is removed; invalid id 404.

### Frontend (admin)
5. `client/src/services/category.js`:
   - `listCategories(params)`, `listManageCategories(params, token)`,
     `createCategory(payload, token)`, `updateCategory(id, payload, token)`,
     `deleteCategory(id, token)` using `apiRequest`.
6. Rewire `client/src/pages/admin/CategoriesPage.jsx` to the API, keeping the
   current design-system look and responsive `TableCard`/`Table` pattern:
   - Loads `/categories/manage` with loading, error + retry, and empty states;
     pagination footer when more than one page; search field (server search
     with debounce) optional if easy, otherwise keep as-is.
   - **Add Category** modal posts `{ name, description, icon, isActive }`
     (icon select from a short Material Symbols list, default
     `restaurant_menu`); shows server/validation errors inline, refreshes the
     table on success and confirms with a toast.
   - Hide / Activate calls `PATCH` with `{ isActive: !active }` and updates
     the row.
   - Delete action (only when `itemCount === 0`) with confirm modal calls
     `DELETE`; blocked message from the API is shown if it happens.
   - Role-aware: `manager` and `admin` see Add / toggle / delete controls;
     `staff` is read-only (no write buttons) using `useAuth`.
   - Icon tile per row from `category.icon`, `Menu Items` column from
     `itemCount` (plain number, header already labels it).
7. Update `client/scripts/render-check.mjs` expected texts for
   `/admin/categories` to heading + loading state.
8. Update `ROLES.md` (category permissions implemented), `progress.md`,
   `task/prompt10.md`; commit.

## Files
- create: `src/validationSchema/category.schema.js`,
  `src/services/category.service.js`,
  `src/controllers/category.controller.js`,
  `src/routes/category.router.js`, `test/categories.test.js`
- modify: `src/app.js`
- create: `client/src/services/category.js`
- modify: `client/src/pages/admin/CategoriesPage.jsx`,
  `client/scripts/render-check.mjs`
- modify: `ROLES.md`, `progress.md`, `task/prompt10.md`

## API and data changes
- `GET /api/v1/categories?page=&limit=&search=` -> public active categories
  `{ success, data: { categories: [...], pagination } }`.
- `GET /api/v1/categories/manage` -> staff+ all categories.
- `POST /api/v1/categories` -> manager/admin, `{ name, description?, icon?,
  isActive?, sortOrder? }` -> 201 `{ success, message, data: { category } }`.
- `PATCH /api/v1/categories/:id` -> manager/admin partial update -> 200.
- `DELETE /api/v1/categories/:id` -> manager/admin -> 200 or 400 when in use.
- No model/collection changes.

## New dependencies
None.

## How to verify
```bash
npm test
cd client && npm run lint && npm run check:pages && npm run build
```
Headless Chrome with server + client running:
- admin/manager `/admin/categories`: list loads; add a category (errors show
  for duplicate name); hide/activate toggles; delete works for an empty
  category and is blocked for one with items.
- staff `/admin/categories`: list visible, no Add / toggle / delete controls.
- customer opening `/api/v1/categories/manage` directly gets 403.

## Open questions
1. Category icon: short select list of Material Symbols names in the Add
   modal (default `restaurant_menu`) — okay?
2. Include Delete (only when the category has no food items) in the UI now,
   or leave delete API-only for later?
3. Public `GET /api/v1/categories` returns active categories with `itemCount`
   and pagination (default limit 50) — fine for the customer menu task?

## Result
Implemented with the recommended defaults.
- Added `src/validationSchema/category.schema.js`, `category.service.js`,
  `category.controller.js`, `category.router.js`; mounted `/api/v1/categories`
  with public active list, staff+ manage list, manager/admin create/patch/delete
  (duplicate name 409, delete blocked while items exist, item counts from
  FoodItem aggregate, pagination + search).
- Added `test/categories.test.js` (role checks, CRUD, duplicate, validation,
  item counts, delete rules, search/pagination); `npm test` passes 29/29.
- Admin Categories screen rewired to the API with loading/error/empty states,
  search + pagination, Add Category modal (icon select, active checkbox,
  duplicate error inline), Hide/Activate toggle, Delete for empty categories
  with confirm, read-only for staff, responsive stacked rows; new
  `services/category.js` and shared `buildQuery` helper in `services/api.js`.
- Verified in headless Chrome: add category, duplicate error, delete empty
  category, hide/activate, search, staff read-only view, 390px layout with no
  overflow, no console errors. Test data cleaned up afterwards.
