# Task 12: Fix optional discount price saving as 0
Status: Done
Date: 2026-12-17

## Request
When adding or editing a food item without filling the optional discount price, the client renders the dish at $0.00 instead of its regular price.

## Analysis
- Root cause is in `src/validationSchema/foodItem.schema.js`. `discountField` preprocesses `""` to `null`, but the following `z.union([z.coerce.number().int().min(0), z.null()])` tries `z.coerce.number()` first, and `Number(null)` is `0`, so empty input becomes `0` instead of `null`.
- Confirmed with a direct parse: `createFoodItemSchema.parse({ ..., discountPrice: "" })` yields `discountPrice: 0`, and `updateFoodItemSchema.parse({ discountPrice: "" })` yields `{ discountPrice: 0 }`.
- The client admin form sends `discountPrice=""` when the discount input is blank, and edit sends it blank to clear a discount. The server stores `0`; the customer menu (`toStorefrontDish`) uses `item.discount ?? item.price`, so `0` is chosen and dishes show $0.00.
- Missing field on create already defaults to `null`, and missing field on update stays `undefined` (does not clear existing discount). That behavior must be preserved.
- Existing rows created through the API while this bug was live may hold `discountPrice: 0` in local MongoDB; they still render as $0.00 after the code fix unless cleaned up or guarded on the client.
- Image upload and role checks are unaffected.

## Plan
1. Fix `discountField` in `src/validationSchema/foodItem.schema.js`: normalize `""`/whitespace/`null`/`undefined` to `null` (undefined left undefined for optional update), convert numeric strings with `Number(trimmed)`, then validate with `z.union([z.null(), z.number().int().min(0)])` without `z.coerce` on `null`.
2. Keep create default `null` and update optional semantics: blank string clears to `null`, absent field leaves discount untouched.
3. Add assertions in `test/foodMenu.test.js`: create without `discountPrice` returns `null`; create with `discountPrice=""` returns `null`; PATCH with `discountPrice=""` clears to `null`; PATCH without `discountPrice` keeps the existing discount; invalid discount text is rejected.
4. Harden client mapping in `client/src/services/menu.js` and `client/src/pages/customer/MenuPage.jsx`: treat `discountPrice` of `null`, `undefined` (and `0` as defensive guard for legacy rows) as no discount.
5. After approval, clean legacy corrupted rows in the local dev database (set `discountPrice: null` where it is `0`) and note it; no schema/migration file needed.
6. Run server tests and client lint/check:pages/build, then update `progress.md`, mark task Done, and commit.

## Files
- modify: `src/validationSchema/foodItem.schema.js` (fix discount preprocessing/validation)
- modify: `test/foodMenu.test.js` (regression tests for blank/absent discount)
- modify: `client/src/services/menu.js` (defensive discount mapping)
- modify: `client/src/pages/customer/MenuPage.jsx` (defensive storefront discount guard)
- modify: `progress.md` (status)

## API and data changes
No endpoint shape changes. Response keeps `discountPrice: number | null`. Existing local DB rows with `discountPrice: 0` will be reset to `null` during verification.

## New dependencies
None.

## How to verify
- `node -e` parse check: blank/absent discount produces `null`/undefined, numeric strings still parse.
- `npm test` passes, including new regression cases.
- `cd client && npm run lint && npm run check:pages && npm run build`.
- Optional live check: add a dish via `/admin/menu` leaving discount blank, confirm customer `/menu` shows its regular price and API returns `discountPrice: null`.

## Open questions
- Is it OK to reset existing local dev rows with `discountPrice: 0` to `null`? (They came from this bug; no production data exists yet.)
