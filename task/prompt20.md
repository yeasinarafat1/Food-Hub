# Task 20: Replace placeholder visuals with real local Unsplash photos
Status: Done
Date: 2026-12-17

## Request
"The website has a lot of placeholders which make it look like a demo — download images from Unsplash, save them in the project and use them, making sure to use relevant images."

## Analysis
Where placeholders are today (all of them are icon tiles, colored panels or initials, not photos):
- **Home** (`client/src/pages/customer/HomePage.jsx`):
  - Hero media panel = primary-colored box with a big `restaurant` icon.
  - Category cards (`CategoryCard` + `HOME_CATEGORIES`) = `bg-primary-container` tile with a Material icon.
  - Featured dishes (`DishCard`) render `dish.imageUrl` when set, else an icon tile. The 8 seeded dishes have `imageUrl: ""`, so the home featured section, the `/menu` grid and the admin Food Menu all show icon tiles.
  - "Our Story & Atmosphere" = two colored boxes with `storefront` / `restaurant` icons.
  - "Your Table Is Waiting" = colored box with an `event_available` icon.
  - Testimonials (`TestimonialCard`) = initials `Avatar`s for 3 guests.
- **Auth** (`AuthLayout`) = solid `bg-primary` panel with a blurred circle, no photo.
- **Menu** (`MenuPage`): dish cards + customization dialog use `dish.imageUrl`; icon fallback stays for dishes without an image.
- **Admin Staff** (`StaffPage`, demo data) = initials avatars (`STAFF` in `data/staff.js`).
- 404 page = icon tile (`room_service`).
- Admin topbar/sidebar and Customers/Users avatars are live account initials, not placeholders — leave those dynamic.

Notes / constraints:
- Network access works: Unsplash search pages (`https://unsplash.com/s/photos/<query>`) list `images.unsplash.com/photo-...` URLs with alt text, and `images.unsplash.com` serves resized JPEGs via `?w=<width>&q=75&auto=format&fit=crop`. Relevance will be picked from the search alt text + a visual check of a contact sheet screenshot with `look_at_image`.
- Static site images belong in `client/public/images/` (served at `/images/...` by Vite dev and included in `vite build` output). Seeded dish `imageUrl`s are plain strings (`/images/dishes/<file>.jpg`); `removeUploadedFile` in `src/config/upload.js` already ignores URLs that do not start with `/uploads/food/`, so deleting a seeded dish will never delete a public image.
- `seedMenu.js` upserts by dish name with `$setOnInsert: { imageUrl: "" }`. To give existing seeded rows photos without overwriting admin-uploaded images, seed will only fill `imageUrl` when it is currently empty.
- Keep image weights reasonable (Unsplash resize params, JPEG, ~q=75): hero 1600w, scene/category 1000–1200w, dishes 800w, avatars 200w; target total under ~5 MB.
- Unsplash License allows free use; record each photo's source page URL in `client/public/images/CREDITS.md`.
- No new npm dependencies; images are downloaded with `curl` during implementation.

Image inventory (all saved locally under `client/public/images/`):
- `hero-dining.jpg` — hero: signature plated dish / wood-fired kitchen
- `tasting-band.jpg` — background for the "Good Food. Great Moments." band
- `categories/burgers.jpg`, `pizza.jpg`, `pasta.jpg`, `rice-meals.jpg`, `drinks.jpg`, `desserts.jpg`
- `story/dining-room.jpg`, `story/chef-plating.jpg`
- `reservation/table.jpg`
- `auth-panel.jpg` — warm restaurant interior for the auth split panel
- `avatars/elena-rostova.jpg`, `avatars/marcus-vance.jpg`, `avatars/sophia-chen.jpg` (matching `TESTIMONIALS` names)
- `dishes/crispy-chicken-burger.jpg`, `pizza-margherita.jpg`, `sea-salt-french-fries.jpg`, `grilled-caesar-salad.jpg`, `grilled-ribeye-steak.jpg`, `spaghetti-carbonara.jpg`, `iced-matcha-latte.jpg`, `chocolate-lava-cake.jpg` (one per seeded dish)
- `staff/*.jpg` for the 4 demo staff on `/admin/staff` (optional — see Open questions)

## Plan
1. Research and download one relevant Unsplash photo per slot above into `client/public/images/` using `curl` with Unsplash resize params; record the source photo page URL and author in `client/public/images/CREDITS.md`.
2. Verify relevance: build a temporary contact-sheet HTML (not committed), screenshot it with `agent-browser`, and ask `look_at_image` whether each tile matches its label (burger, pizza, pasta, ribeye, Caesar salad, fries, matcha latte, lava cake, dining room, chef plating, reservation table, hero, portraits). Replace any mismatch.
3. `client/src/components/ui/CategoryCard.jsx`: accept an `image` prop; render an `<img>` with `object-cover` (icon fallback kept when no image). Add `image` to each `HOME_CATEGORIES` entry in `client/src/data/home.js`.
4. `client/src/pages/customer/HomePage.jsx`: swap the four placeholder panels for photos — hero media (`hero-dining.jpg` with a subtle overlay and the existing "Tonight's Feature" card kept on top), story tiles (`story/dining-room.jpg`, `story/chef-plating.jpg`), reservation panel (`reservation/table.jpg` with the existing "Instant confirmation" card), and add `tasting-band.jpg` as a low-opacity/overlaid background on the "Good Food. Great Moments." band, keeping text contrast readable.
5. Avatars: extend `Avatar` (`client/src/components/ui/Tabs.jsx`) with an optional `src` prop that renders a cropped photo (initial fallback when missing); use it in `TestimonialCard` via a new `avatar` field on `TESTIMONIALS` (and on the optional staff data).
6. `client/src/components/layout/AuthLayout.jsx`: use `auth-panel.jpg` as the left-panel background under a primary-green gradient overlay so the existing copy stays readable.
7. `src/scripts/seedMenu.js`: add `imageUrl: "/images/dishes/<file>.jpg"` to each `SEED_ITEMS` entry; on upsert fill `imageUrl` only when the stored value is currently empty (preserves admin uploads); run `npm run seed:menu` so the local DB dishes get their photos.
8. Verify, update `progress.md`, commit.

## Files
- create: `client/public/images/**` (hero, tasting band, 6 categories, 2 story, 1 reservation, 1 auth panel, 3 avatars, 8 dish photos, optional 4 staff avatars) and `client/public/images/CREDITS.md`
- modify: `client/src/components/ui/CategoryCard.jsx` (photo media with icon fallback)
- modify: `client/src/data/home.js` (category + testimonial image paths)
- modify: `client/src/pages/customer/HomePage.jsx` (hero, story, reservation, tasting band photos)
- modify: `client/src/components/ui/Tabs.jsx` (`Avatar` optional `src`)
- modify: `client/src/components/ui/TestimonialCard.jsx` (pass avatar to `Avatar`)
- modify: `client/src/components/layout/AuthLayout.jsx` (photo background)
- modify: `src/scripts/seedMenu.js` (seed dish `imageUrl`, fill when empty)
- modify: `client/src/data/staff.js` + `client/src/pages/admin/StaffPage.jsx` (only if staff avatars are approved)
- modify: `progress.md`

## API and data changes
None on the API side. Local DB effect: running `npm run seed:menu` fills `imageUrl` for the 8 seeded dishes that have no image today (existing values are never overwritten).

## New dependencies
None.

## How to verify
- All images exist under `client/public/images/`, total size checked, and each URL returns 200 from the client dev server (no 404s in browser network log).
- `look_at_image` on the contact sheet confirms every photo matches its slot (no wrong dish, no unrelated interior/person).
- `npm run seed:menu` then confirm `GET /api/v1/food-items` returns `/images/dishes/...` for the seeded dishes.
- `cd client && npm run lint && npm run check:pages && npm run build` clean; `npm test` still passes.
- Browser check (headless Chrome, temporary QA account removed afterwards): screenshot home (desktop + 390px), `/menu` and `/signin`; confirm photos load, hero text and overlaid cards are readable, no console errors or failed requests.

## Outcome notes
- `look_at_image` was unavailable for this account, so relevance was verified from Unsplash's own embedded photo records (after fixing a first-pass parser that mis-associated descriptions) instead of a vision check; browser checks confirmed all 23 images load with no 404s.
- Staff avatars and the 404 page photo were left out (defaults applied).

## Open questions
1. **Staff avatars (optional):** the admin Staff screen is still demo data; should I add 4 portrait photos for those demo staff rows too (matches "less demo-looking"), or keep avatars for real accounts as initials and skip staff photos?
2. **404 page:** keep the icon tile or use one of the downloaded dining-room photos? (Default: keep the icon, since it's a functional error page.)
3. **Image style:** dark, warm, moody food photography to match the deep-green/bone design tokens (my default) — OK?
