# Task 11: Food menu with image upload (Multer) and frontend rendering
Status: Pending approval (after Task 10)
Date: 2026-12-16

## Request
Build the food menu backend with image upload using Multer, then render the
real menu and uploaded images in the frontend (admin Food Menu and the
customer menu). Categories already exist from Task 10.

## Analysis

- `FoodItem` model exists (`name`, `description`, `category` ref, `price` /
  `discountPrice` in poisha integers, `available`, `featured`, `imageUrl`).
- Category API from Task 10 provides public active categories and staff
  `/manage` list; admin Categories screen can add/hide/delete categories.
- Admin `FoodMenuPage.jsx` uses demo data from `client/src/data/foodMenu.js`
  (no API, icon tiles instead of images).
- Customer `MenuPage.jsx` / `DishCard.jsx` use `client/src/data/menu.js`
  (dollar floats, icon tiles, demo ratings). `CartProvider.add(dishId)`
  looks up demo dishes by numeric id; HomePage quick-add and `/my-orders`
  reorder use demo dishes.
- Client `apiRequest` always JSON-stringifies bodies (no FormData support);
  Vite proxy only forwards `/api`, not `/uploads`.
- `lib/format.js` formats dollars; server money is poisha integers. The UI
  stays in dollars and converts at the service boundary.
- `uploads/` folder does not exist yet and is not in `AGENTS.md`; planned
  root `uploads/` (gitignored, optional `UPLOAD_DIR` env).
- `render-check.mjs` expects demo dish names on `/admin/menu` — must update
  to heading + loading state.
- Role rules (`ROLES.md`): `staff` read-only for menu; `manager`/`admin`
  write.

## Plan

### Backend
1. `src/config/upload.js`:
   - `UPLOAD_DIR` env optional, default `<repo>/uploads`;
     food images in `<UPLOAD_DIR>/food` (folder created when needed).
   - Multer `diskStorage`: random UUID filename + extension from validated
     mimetype (`image/jpeg -> .jpg`, `image/png -> .png`,
     `image/webp -> .webp`), never the original filename.
   - `fileFilter`: only jpeg/png/webp; `limits.fileSize = 5 MB`; field name
     `image`.
   - Helpers: `imageUrlFor(file) -> /uploads/food/<file>`, and
     `removeUploadedImage(imageUrl)` that only deletes paths inside
     `<UPLOAD_DIR>/food`.
2. `src/middlewares/index.js` + `src/app.js`:
   - Serve `/uploads` via `express.static(UPLOAD_DIR)`.
   - `validate` removes `req.file` if a request with an uploaded file fails
     validation.
   - `errorHandler` maps `MulterError` (`LIMIT_FILE_SIZE` -> 400 "Image must
     be 5 MB or smaller") and invalid file type errors to 400.
3. `src/validationSchema/foodItem.schema.js`:
   - `createFoodItemSchema` / `updateFoodItemSchema` coercing multipart
     strings: `name` (2-100), `description` (max 500), `category` (24-hex
     ObjectId string), `price` (integer poisha >= 0), `discountPrice`
     (optional / null; integer poisha >= 0 and < price), `available` /
     `featured` (boolean from `"true"/"false"`), `removeImage` (optional
     boolean).
   - `listFoodItemsQuerySchema`: `page`, `limit` (default 20, max 100),
     `category`, `search`, `featured`, `sort`
     (`featured | price-asc | price-desc`), `available` (manage only).
4. `src/services/foodItem.service.js`:
   - Public shape: `{ id, name, description, category: { id, name, icon },
     price, discountPrice, available, featured, imageUrl, createdAt }`.
   - `listPublicItems(query)`: `available: true` only, filters, sort, paginate.
   - `listManageItems(query)`: all items with optional `available` filter.
   - `createItem(data, file)`: validates category exists (400 otherwise),
     stores `imageUrl` from the uploaded file; if category invalid after
     upload, file cleanup happens via middleware/controller.
   - `updateItem(id, changes, file)`: 404 bad/unknown id; validates category;
     replaces image (deletes old file) or clears it on `removeImage`.
   - `deleteItem(id)`: 404 unknown; deletes image file then the document.
5. `src/controllers/foodItem.controller.js` + `src/routes/foodItem.router.js`:
   - `GET /api/v1/food-items` public list.
   - `GET /api/v1/food-items/manage` staff+ list.
   - `POST /api/v1/food-items` manager/admin, `upload.single("image")`.
   - `PATCH /api/v1/food-items/:id` manager/admin, `upload.single("image")`.
   - `DELETE /api/v1/food-items/:id` manager/admin.
   - Mount at `/api/v1/food-items` in `src/app.js`.
6. `src/scripts/seedMenu.js` + `npm run seed:menu`:
   - Upsert the default categories (Burgers, Pizza, Pasta & Mains, Drinks,
     Desserts) if missing and the demo dishes converted to poisha (no
     images), idempotent by name; prints counts only.
   - Local `.env` optional `ADMIN_*` not needed here; `UPLOAD_DIR` documented
     in `.env.example`.
7. Tests `test/foodMenu.test.js` (temp `UPLOAD_DIR`, local test DB):
   - Public list hides unavailable items and filters/sorts/paginates; public
     payload includes category object and no admin-only fields.
   - Role checks: customer 403 on manage/write, staff 200 on manage and 403
     on POST/PATCH/DELETE, manager/admin allowed.
   - Create with multipart image (`FormData` + `Blob` in Node fetch): file
     exists in temp uploads dir, `imageUrl` served by `GET /uploads/...`,
     invalid mimetype 400, >5 MB 400, unknown category 400.
   - PATCH replaces image and deletes the old file; `removeImage` clears it;
     DELETE removes item + file; validation failure after upload leaves no
     leftover file.

### Frontend
8. `client/src/services/api.js`: support `FormData` body (no JSON stringify,
   no manual `Content-Type`) while keeping `ApiError` handling.
9. `client/src/services/menu.js`:
   - `listPublicFoodItems(params)`, `listManageFoodItems(params, token)`,
     `createFoodItem(formData, token)`, `updateFoodItem(id, formData, token)`,
     `deleteFoodItem(id, token)`.
   - Map API items to UI shape: `{ id, name, description, category,
     categoryId, icon, price: poishaToAmount(price),
     discount: poishaToAmount(discountPrice), available, featured,
     imageUrl }`.
10. `client/src/lib/format.js`: add `poishaToAmount`, `amountToPoisha`,
    `formatPoisha`.
11. `client/vite.config.js`: proxy `/uploads` to `http://localhost:5001`.
12. Admin `FoodMenuPage.jsx`:
    - Load items from `/food-items/manage` and categories from
      `/categories/manage`; loading, error + retry, empty states.
    - Grid/list views render `<img src={item.imageUrl}>` when present,
      category icon tile otherwise.
    - Add/Edit modal: category select from API, price/discount in dollars
      converted to poisha, available/featured checkboxes, file input
      (`accept="image/jpeg,image/png,image/webp"`), current-image preview,
      new-file preview (`URL.createObjectURL`, revoked on cleanup), remove
      image checkbox, submit via `FormData`; server/validation errors shown.
    - Delete modal calls the API and removes the row.
    - `staff` is read-only (no Add/Edit/Delete); `manager`/`admin` write.
13. Customer `MenuPage.jsx` + `DishCard.jsx`:
    - Fetch active categories + available items (limit 100) from public API;
      client-side category/search/sort filtering.
    - `DishCard` renders uploaded photo (fallback icon tile); rating/star row
      hidden when no rating; "Top Rated" sort removed for real data.
    - Detail modal shows the dish photo when present; `?category=` uses API
      category names, `?dish=` uses the API item id.
    - Cart: `CartProvider.add(dish, opts)` stores the dish snapshot (name,
      price, image, icon, category); update `HomePage` quick-add and
      `/my-orders` reorder to pass dish objects. Checkout stays demo.
    - Home page editorial cards stay demo for now.
14. Update `client/scripts/render-check.mjs` for `/admin/menu` (heading +
    loading state).
15. Update `AGENTS.md` (root `uploads/`), `ROLES.md` (menu permissions
    implemented), `progress.md`, `task/prompt11.md`; commit.

## Files
- create: `src/config/upload.js`,
  `src/validationSchema/foodItem.schema.js`,
  `src/services/foodItem.service.js`,
  `src/controllers/foodItem.controller.js`,
  `src/routes/foodItem.router.js`, `src/scripts/seedMenu.js`,
  `test/foodMenu.test.js`
- modify: `src/app.js`, `src/middlewares/index.js`, `package.json`,
  `.gitignore`, `.env.example`, `AGENTS.md`, `ROLES.md`
- create: `client/src/services/menu.js`
- modify: `client/src/services/api.js`, `client/src/lib/format.js`,
  `client/vite.config.js`, `client/src/pages/admin/FoodMenuPage.jsx`,
  `client/src/pages/customer/MenuPage.jsx`,
  `client/src/components/ui/DishCard.jsx`,
  `client/src/hooks/CartProvider.jsx`,
  `client/src/pages/customer/HomePage.jsx`,
  `client/src/pages/customer/OrdersPage.jsx`,
  `client/scripts/render-check.mjs`
- modify: `progress.md`, `task/prompt11.md`

## API and data changes
- `GET /api/v1/food-items` public available list (filters/sort/pagination).
- `GET /api/v1/food-items/manage` staff+ all items.
- `POST/PATCH /api/v1/food-items[/:id]` manager/admin multipart with optional
  `image` and `removeImage`.
- `DELETE /api/v1/food-items/:id` manager/admin.
- Static `/uploads` serving images from `uploads/food/`.
- `FoodItem.imageUrl` stores `/uploads/food/<file>`.

## New dependencies
- `multer` - multipart image upload handling.

## How to verify
```bash
npm test
npm run seed:menu
cd client && npm run lint && npm run check:pages && npm run build
```
Headless Chrome with server + client running:
- admin `/admin/menu`: seeded dishes show, add a dish with an image file,
  image renders in grid/list, edit replaces it, delete removes it;
- staff `/admin/menu`: read-only (no write buttons);
- customer `/menu`: dishes + uploaded images render, category chips/search/
  sort work, Add to Cart still works; `/` home still renders.

## Open questions
1. Home page editorial "Made with Passion" cards stay demo for now (only the
   Menu page and admin Food Menu use the API) — okay, or wire Home featured
   dishes to API `featured` items too?
2. Prices: UI stays in dollars and converts to poisha at the service/API
   boundary — fine?
3. Ratings have no model field; hide star ratings / "Top Rated" sort for real
   dishes instead of adding fake data — okay?
4. Uploads in root `uploads/` (gitignored, served at `/uploads`, optional
   `UPLOAD_DIR` env) — okay?
5. Include `npm run seed:menu` default categories + demo dishes — include?
