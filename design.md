---
name: "FoodHub Design System"
description: "Clean, high-contrast forest-green SaaS design system for FoodHub Restaurant Management System and its customer-facing storefront."
---

## Overview

FoodHub is a modern, commercial-grade Restaurant Management System uniting a calm, high-clarity operations dashboard for restaurant owners and staff with an inviting, photography-led ordering experience for guests. The visual language balances **Corporate / Modern** SaaS precision with **Minimalism**: generous whitespace, crisp 1px borders, pure white elevated cards on a soft off-white canvas, and an authoritative deep forest green (`#174D3A`) paired with fresh green (`#20A36B`) accents.

The interface avoids decorative clutter, excessive gradients, glassmorphism, and oversized display type so staff can scan order queues, floor status, and financial metrics effortlessly, while diners can browse dishes and complete orders without friction.

## Colors

The palette pairs Deep Forest Green (`#174D3A`) for primary navigation, key actions, and brand authority with Fresh Green (`#20A36B`) for active indicators, positive trends, and secondary highlights. All surfaces sit on a soft off-white ground (`#F8FAF8`) with pure white (`#FFFFFF`) cards and subtle `#E7ECE8` borders.

- **Primary (`#174D3A`):** Deep forest green used for the persistent admin sidebar, primary buttons, and active focus states.
- **Secondary (`#20A36B`):** Fresh green used for active nav pills, chart lines, growth indicators, and available status dots.
- **Canvas & Surfaces:** Soft off-white `#F8FAF8` (`surface`) with pure white `#FFFFFF` (`surface-container-lowest`) cards and `#E7ECE8` (`outline`) 1px borders.
- **Typography Colors:** Dark charcoal `#202923` (`on-surface`) for primary copy and `#55615B` (`on-surface-variant`) for accessible secondary labels, with `#78847D` (`muted`) for subtle icons and metadata.
- **Semantic Status:** Soft green, soft amber, soft blue, and soft red containers with high-contrast text for order states, table availability, and stock alerts.

```yaml
colors:
  primary: "#174D3A"
  on-primary: "#FFFFFF"
  primary-container: "#E6F2ED"
  on-primary-container: "#174D3A"
  secondary: "#20A36B"
  on-secondary: "#002111"
  secondary-container: "#E8F6EF"
  on-secondary-container: "#174D3A"
  surface: "#F8FAF8"
  on-surface: "#202923"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F2"
  surface-container: "#EAF0EC"
  on-surface-variant: "#55615B"
  muted: "#78847D"
  outline: "#E7ECE8"
  outline-variant: "#D9E6DD"
  success: "#1B7A4B"
  on-success: "#FFFFFF"
  success-container: "#E6F6EE"
  on-success-container: "#125232"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#991B1B"
  info: "#2563EB"
  on-info: "#FFFFFF"
  info-container: "#DBEAFE"
  on-info-container: "#1E40AF"
```

## Typography

FoodHub uses **Inter** across all interface headlines, navigation, tables, and body copy for crisp legibility at dense dashboard scales as well as clean hierarchy on customer pages. **Source Code Pro** is reserved for tabular order IDs, SKU codes, and receipt figures. All numeric metrics, currency amounts, and table cells use `tabular-nums` for vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The Admin Dashboard uses a **fixed 256px left sidebar** (collapsible to 72px on desktop, slide-over drawer on mobile/tablet) paired with a fluid main content area (`max-w-[1440px]`) and a 12-column responsive CSS Grid. The Customer Website uses a centered `max-w-[1200px]` container with generous section breathing room. Spacing follows a strict 4px/8px grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast and crisp 1px borders** (`#E7ECE8`) rather than heavy drop shadows. Cards sit on `#FFFFFF` (`surface-container-lowest`) over the `#F8FAF8` (`surface`) canvas with a subtle `shadow-sm` (`0 1px 2px rgba(23, 77, 58, 0.04)`). Glassmorphism (`backdrop-blur`) and heavy multi-stop gradients are strictly avoided.

## Shapes

Cards and primary containers use friendly, modern rounded corners between **10px and 14px** (`rounded-DEFAULT` 10px, `rounded-md` 12px, `rounded-lg` 14px). Buttons and inputs use `10px` (`rounded-DEFAULT`) or `8px` (`rounded-sm` / `rounded-DEFAULT`), while status badges and pills use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 14px
  xl: 18px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and understated. Interactive controls respond immediately to hover and press states without bouncy or decorative loops.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, operational, and calm. Staff-facing copy is concise and scannable ("Pending Orders", "Mark Ready", "Only 5 kg left"). Customer-facing copy is warm and appetizing without buzzwords ("Fresh ingredients, crafted daily").
- **Capitalisation:** Title Case for navigation items, page titles, and primary CTAs ("Add Food Item", "Order Online"); Sentence case for helper descriptions, table subtitles, and notifications.
- **Numbers & Currency:** Use `tabular-nums` on all prices, totals, percentages, and timestamps. Format currency consistently (`$28,750` or `$18.50`) and relative times concisely (`2m ago`, `12m ago`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** use pure white `#FFFFFF` cards with 1px `#E7ECE8` borders on the `#F8FAF8` background.
- **Do** use Deep Forest Green (`#174D3A`) for the admin sidebar, primary buttons, and active states, and Fresh Green (`#20A36B`) for active sidebar pills, chart highlights, and positive trends.
- **Do** pair semantic status colors with clear text labels and subtle tinted containers (`success-container`, `warning-container`, `info-container`, `error-container`).
- **Don't** use glassmorphism (`backdrop-blur`), neon/multi-stop gradients, or oversized display typography.
- **Don't** add decorative badges, `border-l-4` accent stripes, or generic template clutter.
