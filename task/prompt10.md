# Task 10: Food menu with image upload (Multer) and frontend rendering
Status: Pending approval
Date: 2026-12-16

## Request
Build the food menu backend with image upload using Multer, then render the
real menu and uploaded images in the frontend (admin Food Menu and the
customer menu).

## Analysis

### Current state
- Models exist: `Category` (name, description, icon, isActive, sortOrder),
  `FoodItem` (name, description, category ref, `price` / `discountPrice` in
  poisha integers, available, featured, `imageUrl`), `User` roles.
- There are no category or food-item routes/services/controllers; only auth
  and `/api/v1/users` exist. No upload handling or static file serving.
- Admin `FoodMenuPage.jsx` and `CategoriesPage.jsx` work on demo data in
  `client/src/data/foodMenu.js` / `categories.js` (no API calls, category
  icon tiles instead of photos).
- Customer `MenuPage.jsx` and `DishCard.jsx` use `client/src/data/menu.js`
  (`MENU_DISHES`, dollar floats, icon tiles, star ratings from demo data).
  Cart (`CartProvider` + `useCart`) looks up demo dishes by numeric id;
  HomePage featured cards and `/my-orders` reorder also use demo dishes.
- Client `apiRequest` always JSON-stringifies the body (no FormData support),
  and the Vite proxy only forwards `/api` (not `/uploads`).
- `lib/format.js` formats dollar values; server money is poisha integers
  (`AGENTS.md` rule). Demo UI uses dollars, so the client service layer needs
  poisha <-> display conversion at the boundary.
- `AGENTS.md` folder structure has no uploads folder; adding one needs its
  approval (proposed: root `uploads/`, gitignored, optional `UPLOAD_DIR` env).
- `render-check.mjs` expects demo dish names ("Crispy Chicken Burger") on
  `/admin/menu`; once the page loads from the API the SSR output shows the
  heading + loading state instead, so the expectations need updating.
- Role rules in `ROLES.md`: restaurant management screens/reads for `staff`,
  `manager`, `admin`; writes restricted to `manager`/`admin`.

### Proposed backend design

**Upload storage (`src/config/upload.js`)**
- `UPLOAD_DIR` env optional, default `<repo>/uploads`, food images go to
  `<UPLOAD_DIR>/food`; served read-only at `/uploads` via
  `express.static(UPLOAD_DIR)`.
- Multer `diskStorage` with random UUID filename + extension chosen from the
  validated mimetype (never the original filename):
  `image/jpeg -> .jpg`, `image/png -> .png`, `image/webp -> .webp`.
- `fileFilter` accepts only those three mimetypes; `limits.fileSize = 5 MB`;
  field name `image`.
- `uploads/` is gitignored (runtime data), documented in `AGENTS.md`.
- `errorHandler` maps multer errors to 400 (`LIMIT_FILE_SIZE` -> "Image must
  be 5 MB or smaller", invalid type -> 400). If validation fails after an
  upload, the uploaded file is removed (cleanup in `validate` middleware /
  controller error path).
- Stored `FoodItem.imageUrl` is the public path `/uploads/food/<file>`.
  Replacing an image or deleting an item removes the old file from disk
  (only paths inside the uploads folder, path-safe).

**Category API (`src/routes/category.router.js`, `/api/v1/categories`)**
- `GET /` public: active categories only, sorted by `sortOrder` then name,
  each with computed `itemCount` (count of food items in it).
- `GET /manage` (`staff`, `manager`, `admin`): all categories with itemCount.
- `POST /` (`manager`, `admin`): name, description, icon, isActive, sortOrder.
- `PATCH /:id` (`manager`, `admin`): partial update; toggle `isActive`.
- `DELETE /:id` (`manager`, `admin`): 400 when items still reference it.

**Food item API (`src/routes/foodItem.router.js`, `/api/v1/food-items`)**
- `GET /` public: available items only; query `category`, `search`,
  `featured`, `sort` (`featured | price-asc | price-desc`), `page`, `limit`
  (default 20, max 100); returns category object `{ id, name, icon }` plus
  `imageUrl` so the storefront never needs a second lookup.
- `GET /manage` (`staff`, `manager`, `admin`): all items including
  unavailable, filters `category`, `search`, `available`, pagination.
- `POST /` (`manager`, `admin`, multipart/form-data): fields name, description,
  category, price (poisha integer), discountPrice (optional poisha < price),
  available, featured, optional `image` file. Validates category exists →
  400 when unknown; clears uploaded file if validation fails.
- `PATCH /:id` (`manager`, `admin`, multipart/form-data): partial update;
  optional new `image` (replaces and deletes the old file) or
  `removeImage=true` to clear it.
- `DELETE /:id` (`manager`, `admin`): deletes item + image file.
- Zod schemas in `src/validationSchema/category.schema.js` and
  `foodItem.schema.js` coerce multipart string values (booleans, numbers).

**Seed command (`npm run seed:menu`)**
- `src/scripts/seedMenu.js` upserts the default categories (Burgers, Pizza,
  Pasta & Mains, Drinks, Desserts) and the demo dishes from the client data
  converted to poisha (no images) so the screens are not empty before admins
  upload photos. Idempotent by name; prints only a count summary.

### Proposed frontend design

**Services**
- `client/src/services/api.js`: support `FormData` bodies (do not set
  `Content-Type`, pass `body` as-is) so uploads work with the existing
  `ApiError` handling.
- `client/src/services/menu.js`: public/manage list functions + create/update/
  delete for categories and food items (FormData for item create/update).
- `client/src/lib/format.js`: `poishaToAmount`, `amountToPoisha`,
  `formatPoisha` helpers; API items are mapped to the UI shape at the service
  boundary (prices shown in dollars as today, stored as poisha server-side).
- Vite proxy: add `/uploads` -> `http://localhost:5001`.

**Admin Food Menu (`pages/admin/FoodMenuPage.jsx`)**
- Replace demo data with API data: loading, error + retry, empty states;
  categories for the category filter and form select come from the API.
- Grid and list views render uploaded images (`<img src={item.imageUrl}>`)
  with the category icon tile as fallback when there is no image.
- Add/Edit modal: file input (`accept="image/jpeg,image/png,image/webp"`),
  current image preview, new-file preview, remove-image option, validation,
  submit via `FormData`; delete confirm calls the API.
- Read-only for `staff` (Add/Edit/Delete hidden or disabled); `manager` and
  `admin` can manage, matching `ROLES.md`.

**Admin Categories (`pages/admin/CategoriesPage.jsx`)** — included in this task
- Wire the existing screen to the Category API with loading/error/empty states:
  - **Add Category** modal posts `{ name, description, icon, isActive }` to
    `POST /api/v1/categories` (icon defaults to `restaurant_menu`), shows the
    server error (duplicate name etc.) and refreshes the table; writes only
    for `manager`/`admin` (staff read-only).
  - Hide / Activate toggles `isActive` via `PATCH /api/v1/categories/:id`.
  - Newly added categories immediately appear in the Food Menu category filter
    and the Add/Edit dish category select (`GET /api/v1/categories/manage`).
  - Item counts in the Menu Items column come from the API (`itemCount`).

**Customer Menu (`pages/customer/MenuPage.jsx`, `DishCard.jsx`)**
- Fetch active categories + available food items once (limit 100) from the
  public API; keep client-side category/search/sort filtering for instant UX.
- `DishCard` shows the uploaded photo when `imageUrl` exists (fallback keeps
  the icon tile); rating/star UI hidden when the item has no rating, and the
  "Top Rated" sort is removed for real data.
- Dish detail modal shows the dish photo when present.
- Cart: update `CartProvider` so `add(dish, opts)` stores the dish snapshot
  (name, price, image, icon, category) instead of looking up demo data by id;
  update `HomePage` quick-add and `/my-orders` reorder to pass dish objects.
  Checkout stays demo for now.
- Home page editorial featured cards stay demo content in this task (open
  question); `?category=` deep links use API category names; `?dish=` uses
  the API item id.

**SSR check**
- `render-check.mjs`: update `/admin/menu` and `/admin/categories`
  expectations to the page heading + loading text (data now loads in the
  browser), and add a check that the public menu page still renders its
  heading/sections.

## Plan
1. Add `src/config/upload.js` + `uploads/` folder (gitignored), static
   `/uploads` route, multer error mapping in `errorHandler`, `validate`
   cleanup of `req.file` on failure, `.env.example` notes `UPLOAD_DIR`
   (optional).
2. Add category validation/service/controller/router and mount
   `/api/v1/categories`; add `validateQuery` already available.
3. Add food-item validation/service/controller/router with multer upload,
   image replace/remove cleanup, and mount `/api/v1/food-items`.
4. Add `src/scripts/seedMenu.js` and `npm run seed:menu`.
5. Add backend tests `test/foodMenu.test.js` (categories CRUD + roles; food
   item CRUD with multipart upload into a temp `UPLOAD_DIR`, static serving,
   invalid type/size rejection, replace/delete file cleanup, public list hides
   unavailable, role checks for staff/customer/manager/admin).
6. Client: update `api.js` (FormData), add `services/menu.js`, money helpers,
   Vite `/uploads` proxy.
7. Rewire admin `FoodMenuPage.jsx` and `CategoriesPage.jsx` to the API with
   image upload/preview and role-aware write controls.
8. Rewire customer `MenuPage.jsx` + `DishCard.jsx` to the public API, render
   uploaded images, update cart snapshot handling (`CartProvider`,
   `HomePage`, `/my-orders`).
9. Update `render-check.mjs`, `AGENTS.md` (uploads folder / config),
   `ROLES.md` (menu/category write rules implemented), `progress.md`.
10. Verify: `npm test`; `npm run seed:menu`; client `lint`, `check:pages`,
    `build`; headless Chrome: admin adds a dish with an image (and one
    without), image renders in admin grid/list and on the customer menu, edit
    replaces the image, delete removes it; staff sees read-only menu; customer
    menu filters/search work; no console errors.
11. Set task status `Done`, update `progress.md`, commit.

## Files
- create: `src/config/upload.js`, `src/services/category.service.js`,
  `src/controllers/category.controller.js`, `src/routes/category.router.js`,
  `src/services/foodItem.service.js`, `src/controllers/foodItem.controller.js`,
  `src/routes/foodItem.router.js`, `src/validationSchema/category.schema.js`,
  `src/validationSchema/foodItem.schema.js`, `src/scripts/seedMenu.js`,
  `test/foodMenu.test.js`
- modify: `src/app.js`, `src/middlewares/index.js`, `package.json`,
  `.gitignore`, `.env.example`, `AGENTS.md`, `ROLES.md`
- create: `client/src/services/menu.js`
- modify: `client/src/services/api.js`, `client/src/lib/format.js`,
  `client/vite.config.js`, `client/src/pages/admin/FoodMenuPage.jsx`,
  `client/src/pages/admin/CategoriesPage.jsx`,
  `client/src/pages/customer/MenuPage.jsx`,
  `client/src/components/ui/DishCard.jsx`,
  `client/src/hooks/CartProvider.jsx`, `client/src/pages/customer/HomePage.jsx`,
  `client/src/pages/customer/OrdersPage.jsx`, `client/scripts/render-check.mjs`
- modify: `progress.md`, `task/prompt10.md`

## API and data changes
- `GET /api/v1/categories` (public, active), `GET /api/v1/categories/manage`
  (staff+), `POST/PATCH/DELETE /api/v1/categories[/:id]` (manager/admin).
- `GET /api/v1/food-items` (public, available + filters + pagination),
  `GET /api/v1/food-items/manage` (staff+), `POST/PATCH/DELETE
  /api/v1/food-items[/:id]` (manager/admin, multipart `image` optional).
- Static files under `/uploads` (images in `/uploads/food/`).
- `FoodItem.imageUrl` stores the public upload path.
- Roles: `staff` read-only for menu/categories; `manager`/`admin` write.

## New dependencies
- `multer` — multipart image upload handling.

## How to verify
```bash
npm test
npm run seed:menu
cd client && npm run lint && npm run check:pages && npm run build
```
Headless Chrome with server + client running:
- admin `/admin/menu`: seeded dishes show, add a dish with an image file,
  image appears in grid/list, edit replaces it, delete removes it;
- staff `/admin/menu`: read-only (no write buttons), `/admin/users` still
  admin-only;
- customer `/menu`: dishes and uploaded images render, category chips/search/
  sort work, Add to Cart still works; `/` home still renders;
- uploaded image URL `/uploads/food/...` loads through the Vite proxy.

## Open questions
1. ~~Include the Category API and wire the existing Categories admin screen
   in this same task?~~ Confirmed: yes — adding/managing categories is part
   of this feature (see the Admin Categories section).
2. Write access: `manager` + `admin` can create/edit/delete dishes and
   categories, `staff` is read-only (per `ROLES.md`) — confirm?
3. Uploads stored in root `uploads/` (gitignored, served at `/uploads`,
   optional `UPLOAD_DIR` env) — okay?
4. Add `npm run seed:menu` to seed default categories + demo dishes (no
   images) so the menu is not empty before uploads — include?
5. Home page editorial "Made with Passion" cards stay demo for now (only the
   Menu page and admin Food Menu use the API) — okay, or wire Home featured
   dishes to API `featured` items too?
6. Prices: keep the UI in dollars (as today) and convert to poisha at the
   service/API boundary — fine?
7. Ratings have no model field; hide star ratings/"Top Rated" sort for real
   dishes instead of adding fake data — okay?
