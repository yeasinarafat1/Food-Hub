# Design system reference

`DesignSystemPage.jsx` is the visual contract for the app: every token and
shared component from `design.md` rendered on one page. It was the `/` route
while the foundation was being built and is now kept here as a reference file.

It is intentionally **not** part of the router and not included in the Vite
build. Render it again by importing it from `src/app/router.jsx` on a scratch
route if you need to review the tokens.

- Tokens live in `src/index.css` (Tailwind v4 `@theme`).
- Primitives live in `src/components/ui`.
- Layout shells live in `src/components/layout`.
