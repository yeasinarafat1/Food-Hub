# Menu Upload + Category Management Summary

Status: Split into two tasks
- Category management (backend API + admin Categories screen): `task/prompt10.md` (do this first)
- Food menu with image upload (Multer) + frontend rendering: `task/prompt11.md`

This file is the combined summary from before the split; see the task files for the exact plans.
Last updated: 2026-12-16

## Request
Build the food menu backend with image upload using Multer, render the real
menu and uploaded images in the frontend (admin Food Menu + customer menu),
and include category management (adding/managing categories) as part of this
feature.

## What is included for categories (confirmed)

### Category API (`/api/v1/categories`)
- `GET /` - public: active categories only, sorted by `sortOrder` then name,
  each with computed `itemCount`.
- `GET /manage` - `staff`, `manager`, `admin`: all categories with `itemCount`.
- `POST /` - `manager`, `admin`: create category `{ name, description, icon,
  isActive, sortOrder }`.
- `PATCH /:id` - `manager`, `admin`: partial update (toggle `isActive`).
- `DELETE /:id` - `manager`, `admin`: blocked (400) while food items still
  reference the category.

### Admin Categories screen (`client/src/pages/admin/CategoriesPage.jsx`)
- Wired to the Category API with loading, error and empty states.
- **Add Category** modal posts `{ name, description, icon, isActive }` to
  `POST /api/v1/categories` (icon defaults to `restaurant_menu`), shows the
  server error (e.g. duplicate name), and refreshes the table.
- Hide / Activate toggles `isActive` via `PATCH /api/v1/categories/:id`.
- Menu Items column comes from the API (`itemCount`).
- Writes are only for `manager` and `admin`; `staff` is read-only.
- Newly added categories immediately appear in the Food Menu category filter
  and the Add/Edit dish category select (`GET /api/v1/categories/manage`).

## Backend plan

### Multer image uploads (`src/config/upload.js`)
- Root `uploads/` folder (gitignored, optional `UPLOAD_DIR` env) served at
  `/uploads` via `express.static`; food images saved in `uploads/food/`.
- Multer `diskStorage` with random UUID filename + extension from validated
  mimetype (`image/jpeg -> .jpg`, `image/png -> .png`, `image/webp -> .webp`).
- Only JPEG/PNG/WebP accepted, max 5 MB, multipart field name `image`.
- Multer errors mapped to 400 in `errorHandler`; uploaded file is removed if
  validation fails after upload.
- `FoodItem.imageUrl` stores the public path `/uploads/food/<file>`.
- Replacing an image or deleting an item removes the old file safely (only
  paths inside the uploads folder).

### Food item API (`/api/v1/food-items`)
- `GET /` - public: available items only; query `category`, `search`,
  `featured`, `sort` (`featured | price-asc | price-desc`), `page`, `limit`
  (default 20, max 100); returns category `{ id, name, icon }` + `imageUrl`.
- `GET /manage` - staff roles: all items including unavailable, filters
  `category`, `search`, `available`, pagination.
- `POST /` - manager/admin, multipart: name, description, category, `price`
  (poisha integer), optional `discountPrice` (< price), `available`,
  `featured`, optional `image` file.
- `PATCH /:id` - manager/admin, multipart partial update; optional new
  `image` (replaces old) or `removeImage=true`.
- `DELETE /:id` - manager/admin: removes item and its image file.
- Zod schemas coerce multipart string values; category is validated to exist.

### Seed command
- `npm run seed:menu` (`src/scripts/seedMenu.js`) upserts default categories
  (Burgers, Pizza, Pasta & Mains, Drinks, Desserts) and demo dishes converted
  to poisha (no images), idempotent by name, so screens are not empty before
  admins upload photos.

## Frontend plan

### Services and helpers
- `client/src/services/api.js`: support `FormData` bodies (no JSON
  stringify / Content-Type; keep existing `ApiError` handling).
- New `client/src/services/menu.js`: public/manage list + create/update/delete
  for categories and food items (FormData for item create/update).
- `client/src/lib/format.js`: `poishaToAmount`, `amountToPoisha`,
  `formatPoisha`; UI stays in dollars, API stores poisha (converted at the
  service boundary).
- Vite proxy adds `/uploads` -> `http://localhost:5001`.

### Admin Food Menu (`pages/admin/FoodMenuPage.jsx`)
- Real API data with loading, error + retry, and empty states.
- Category filter and form select come from the API.
- Grid and list views render uploaded images (`<img src={item.imageUrl}>`),
  falling back to the category icon tile when there is no image.
- Add/Edit modal: file input (`accept="image/jpeg,image/png,image/webp"`),
  current image preview, new-file preview, remove-image option, validation,
  submit via `FormData`.
- Delete confirm calls the API.
- `staff` is read-only (no Add/Edit/Delete); `manager` and `admin` can write.

### Customer Menu (`pages/customer/MenuPage.jsx`, `DishCard.jsx`)
- Fetches active categories + available items (limit 100) from the public API;
  category/search/sort filtering stays client-side for instant UX.
- `DishCard` shows the uploaded photo when `imageUrl` exists (icon fallback),
  hides star rating when there is no rating.
- Dish detail modal shows the dish photo when present.
- Cart updated: `CartProvider.add(dish, opts)` stores the dish snapshot;
  HomePage quick-add and `/my-orders` reorder pass dish objects. Checkout
  stays demo for this task.
- Home page editorial featured cards stay demo for now; `?category=` deep
  links use API category names, `?dish=` uses the API item id.

### SSR check
- `render-check.mjs`: `/admin/menu` and `/admin/categories` expectations
  updated to heading + loading text (data now loads in the browser).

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
  `client/src/hooks/CartProvider.jsx`,
  `client/src/pages/customer/HomePage.jsx`,
  `client/src/pages/customer/OrdersPage.jsx`, `client/scripts/render-check.mjs`
- modify: `progress.md`, `task/prompt10.md`

## API and data changes
- Categories: `GET /api/v1/categories` (public active),
  `GET /api/v1/categories/manage` (staff+),
  `POST/PATCH/DELETE /api/v1/categories[/:id]` (manager/admin).
- Food items: `GET /api/v1/food-items` (public, available + filters +
  pagination), `GET /api/v1/food-items/manage` (staff+),
  `POST/PATCH/DELETE /api/v1/food-items[/:id]` (manager/admin, multipart
  `image` optional).
- Static files under `/uploads` (images in `/uploads/food/`).
- `FoodItem.imageUrl` stores the public upload path.
- Roles: `staff` read-only for menu/categories; `manager`/`admin` write.

## New dependencies
- `multer` - multipart image upload handling.

## How to verify
```bash
npm test
npm run seed:menu
cd client && npm run lint && npm run check:pages && npm run build
```
Headless Chrome with server + client running:
- admin `/admin/categories`: add a category, it appears in the table and in
  the dish category select; hide/activate works;
- admin `/admin/menu`: seeded dishes show, add a dish with an image file,
  image renders in grid/list, edit replaces it, delete removes it;
- staff `/admin/menu`: read-only (no write buttons);
- customer `/menu`: dishes and uploaded images render, category chips/search/
  sort work, Add to Cart still works;
- uploaded image URL `/uploads/food/...` loads through the Vite proxy.

## Remaining open questions (defaults recommended)
1. Write access: `manager` + `admin` create/edit/delete dishes and categories,
   `staff` read-only (per `ROLES.md`) - confirm?
2. Uploads stored in root `uploads/` (gitignored, served at `/uploads`,
   optional `UPLOAD_DIR` env) - okay?
3. Add `npm run seed:menu` to seed default categories + demo dishes (no
   images) so the menu is not empty before uploads - include?
4. Home page editorial "Made with Passion" cards stay demo for now (only the
   Menu page and admin Food Menu use the API) - okay, or wire Home featured
   dishes to API `featured` items too?
5. Prices: keep the UI in dollars (as today) and convert to poisha at the
   service/API boundary - fine?
6. Ratings have no model field; hide star ratings/"Top Rated" sort for real
   dishes instead of adding fake data - okay?

Resolved: category management (Category API + Add Category / hide-activate
in the admin Categories screen) is included in this feature.
