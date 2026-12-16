# Task 5: Customer storefront, auth screens and 404

Status: Done
Date: 2026-12-16

## Request

Build the customer-facing UI from `design/` on the task 3 tokens and primitives: home, menu & checkout, orders & reservations, sign in, sign up, and the 404 page. Static demo content only.

## Analysis

Depends on task 3 (tokens, primitives, `CustomerLayout`, `AuthLayout`). The three customer pages and two auth pages are self-contained; they reuse `Button`, `Badge`, `Card`, `Input`, `Field`, `Modal` and the footer.

Inventory:

- **Home** — transparent navbar over a photo hero, "Explore Our Kitchen" category strip, featured dishes ("Made with Passion, Served with Love"), brand story section with image, reservation call-to-action ("Your Table Is Waiting"), testimonials ("Loved by Diners Across Town"), "Something Delicious Is Coming" banner, four-column footer.
- **Menu & Checkout** — page hero, category chips, sort control, dish grid with add-to-cart, food detail modal, cart summary, order & payment form.
- **Orders & Reservations** — order history cards with status badges, reservation form and upcoming reservation summary.
- **Sign in / Sign up** — brand panel with quote, email/password fields with show-password toggle, remember/forgot links, social buttons, cross-links.
- **404** — full-page layout, headline "This Table Isn't on Our Floor Plan", link home and to the menu.

Needs beyond task 3 primitives: hero section component, category card, dish card, testimonial card, cart line item and footer link group. Cart interaction is local `useState` only; checkout submit is a no-op.

Risks: the mockups use remote Unsplash/Google images. I will keep remote photos only where the layout depends on photography (hero, story, dish cards), using the same URLs as the mockups, and note that they are placeholders to be replaced by local assets later. Auth forms will not call `/auth/*` in this task; that is a later feature task with the services layer.

## Plan

1. Add the missing pieces: `Hero`, `CategoryCard`, `DishCard`, `TestimonialCard`, `CartItem`, `FooterLinkGroup`.
2. Build Home, Menu & Checkout, Orders & Reservations.
3. Build Sign in and Sign up on `AuthLayout`, including password visibility toggle and accessible labels; submits are disabled no-ops.
4. Build the 404 page and wire the catch-all route.
5. Verify build, lint, route walk, keyboard use on forms, and mobile layouts.
6. Record result in this file and `progress.md`.

## Files

- create: `client/src/pages/customer/{HomePage,MenuPage,OrdersPage}.jsx`
- create: `client/src/pages/auth/{SignInPage,SignUpPage}.jsx`
- create: `client/src/data/{home,menu,reservations}.js`
- create: `client/src/components/ui/{Hero,CategoryCard,DishCard,TestimonialCard,CartItem,FooterLinkGroup}.jsx`
- modify: `client/src/app/router.jsx`
- modify: `client/src/pages/NotFoundPage.jsx` (shared 404 layout)

## API and data changes

None. `POST /auth/login` and `/auth/register` stay unused until the auth feature task.

## New dependencies

None.

## How to verify

```powershell
cd client
npm run lint
npm run build
npm run dev   # /, /menu, /my-orders, /signin, /signup and a bad URL
```

## Open questions

1. Keep the mockups' remote Unsplash photos for now, or replace them with local placeholder graphics in this task?
2. Sign in / sign up: leave submits disabled with a note, or wire them to the server now (that grows the task and needs the `services/` layer)?

## Result

Built and verified on 2026-12-16.

- Storefront pages: `/` (home), `/menu` (menu + checkout), `/my-orders` (tracking, history, reservation form). All render inside `CustomerLayout` with the announcement bar, navbar and four-column footer.
- Auth pages `/signin` and `/signup` render in `AuthLayout`, whose left panel copy now differs per route (Welcome Back / Join FoodHub).
- `NotFoundPage` is the full-page 404 with the mockup copy and links to home and menu.
- Static demo content lives in `client/src/data/{home,menu,reservations}.js`; no `fetch` anywhere in the client.
- Cart is client state only (`hooks/useCart.js` + `hooks/CartProvider.jsx`), shared by the navbar badge, home quick-add, menu checkout and order reorder. Reloading resets it to the mockup's two demo lines.
- Category and dish deep links use `?category=` and `?dish=` so footer/nav/home links drive the menu page; dish detail resets its portion/qty state per dish.
- Every demo action (add/customize/clear bag, place order, reorder, reservation, newsletter, auth submits, social, policy links) shows an honest "Demo only" toast; nothing pretends to persist.

Deviations from the plan:

1. **No remote photos.** Hero, story and dish media use the existing brand-panel treatment (primary-container tiles with Material `Icon`s), matching task 4. The mockup photo URLs are not referenced, so nothing breaks offline and no third-party asset is loaded. Replace with local photography later if desired.
2. **Auth submits are not disabled.** They are real submit buttons that validate required fields in the browser and then show a demo toast. That exercises the form and matches the mockups; no `/auth/*` call is made.
3. **Fonts.** Headings use the existing Inter type tokens; the mockups' Fraunces serif is not added (same decision as tasks 3 and 4).
4. **Small additions beyond the plan:** `QuantityStepper`, `PasswordField`, `hooks/useCart.js` + `hooks/CartProvider.jsx`, an announcement bar in `CustomerLayout`, a `secondary` tone on `BadgeNumeric`, an `align="start"` option on the shared `Checkbox` (for the two-line terms label), `FilterChips` reuse instead of a local chip row, and the mockup's Portland hours string in `data/settings.js`.
5. **Removed** the now-unused `client/src/pages/ScreenPlaceholder.jsx` (dead code once the four stubs were replaced).

Verification run:

- `npm run lint` — clean, no warnings.
- `npm run build` — ok (`dist` 43.42 kB CSS, 412.06 kB JS; design-system page not in the bundle).
- `npm run check:pages` — 16/16 routes render with no console warnings, now covering `/`, `/menu`, `/my-orders`, `/signin`, `/signup` and the 404.
- Dev server on port 5199 returned 200 for `/`, `/menu`, `/menu?category=Pizza`, `/menu?dish=3`, `/my-orders`, `/my-orders#reservations`, `/signin`, `/signup`, `/no-such-page` and `/admin/dashboard`.
- Server `npm test` still passes 3/3 (server untouched).

Real-browser pass (headless Chrome via agent-browser, dev server on port 5188):

- Home: hero and sections render; quick-add increments the navbar badge (2 → 3); newsletter rejects empty/invalid email natively and shows the demo note for a valid one; category card deep-links to `/menu?category=Burgers`.
- Menu: category filter and counts match; `?dish=3` opens the detail modal; modal traps Tab (12 presses stayed inside), Escape closes it, removes `dish` from the URL and returns focus to the triggering Customize button; portion + extra selections recalculate the price ($14.00 → $19.50) and add a separate cart line (badge 3 → 4); unknown `?category=` falls back to All Dishes.
- Checkout: Delivery hides the table select; Clear bag empties the bag and disables Place Order; Place Order with valid name/phone shows the "Demo only" toast and stays on the page; cart icon navigates to `/menu#checkout` with the section scrolled below the sticky header.
- Orders: Reorder adds the past order's items (badge 2 → 4); reservation requires name/phone, then shows the confirmation panel and toast; `/my-orders#reservations` scrolls to the form.
- Auth: show/hide password toggles on both forms; sign-in and sign-up validate required fields and terms, then show the demo toast without navigating; cross-links swap between `/signin` and `/signup`.
- 404: `/no-such-page` renders the full-page 404 with both links. No console errors or failed requests on any route.
- Mobile (390×844): no horizontal overflow on `/`, `/menu`, `/my-orders`, `/signin`, `/signup`, 404; mobile menu opens with all links and navigates on click.
- Finding: the mobile menu does not close on Escape (only the toggle button or a link click). Left as-is; Modal/Drawer escape handling is unaffected.
- Screenshots saved to `shots/t5-home-desktop.png`, `shots/t5-menu-desktop.png`, `shots/t5-home-mobile.png` (untracked; visual inspection via look_at_image was unavailable — the vision call returned HTTP 403 — so layout was checked by DOM overflow measurements only).
