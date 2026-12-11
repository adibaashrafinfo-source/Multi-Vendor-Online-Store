# Project: [Your Brand Name] — Multi-Vendor Marketplace

Read this file first, every session, before touching code.

## What this is

Multi-vendor e-commerce marketplace. Customers buy from many independent
vendors in one cart/checkout; vendors self-signup and manage their own
catalog after admin approval; admin controls commission, payouts, courier.

**Design structure is inspired by Temu's layout pattern** (deal-driven grid,
countdown timers, gamified homepage) — see `design/layout-spec.md` for the
section-by-section breakdown. **Brand identity is our own**: orange (#FF6A00)
+ black (#111111), see `design/design-tokens.json`. Never pull in Temu's name,
logo, or exact color palette anywhere in the UI or copy.

## Stack (do not deviate without asking)

- Next.js 14, App Router, TypeScript
- Prisma ORM → MySQL (this project's own cPanel-hosted DB — no Supabase, no
  other third-party managed DB)
- next-auth (Credentials provider, JWT session), role-based middleware
- Plain CSS with tokens from `design/design-tokens.json` (no Tailwind unless
  explicitly asked to add it — don't introduce a second styling system)

## Source of truth

- `prisma/schema.prisma` — the data model. Extend it, don't fork it; every
  new feature maps to a field/table here before any UI gets built.
- `design/design-tokens.json` — colors, type scale, spacing, radius. Pull
  every value used in a component from here, never hardcode a hex.
- `design/layout-spec.md` — what each page/section contains and in what
  order. Build to this spec; it is deliberately generic-e-commerce-pattern,
  not a pixel copy of any specific site.
- `design/build-prompts.md` — the ordered list of what to build next, in
  Claude Code session-sized chunks. Work through it top to bottom unless the
  user redirects.

## Business rules (don't re-derive these, they're already decided)

- Commission: per-vendor override in `Vendor.commissionPct`, else
  `DEFAULT_COMMISSION_PERCENT` env var. Snapshot the rate onto `OrderItem` at
  checkout time — never recompute historical commission from a rate that
  might change later.
- One customer cart → one `Order`, but `OrderItem`s carry their own
  `vendorId` so fulfillment, payout and dashboard views split per vendor
  automatically. Don't build a "one order per vendor" model — this is
  intentional and already implemented in `src/app/api/checkout/route.ts`.
- Vendor login is blocked until `Vendor.status === "APPROVED"` (see
  `src/lib/auth.ts`). Don't relax this for convenience during dev — use the
  seeded admin account to approve a test vendor instead.
- Payment: bKash/Nagad start as manual-verification (`PENDING_VERIFICATION`)
  until merchant API credentials exist. Don't block other work on having
  those credentials.
- Payouts are batched per vendor from delivered, not-yet-paid-out
  `OrderItem`s (`src/app/api/admin/payouts/route.ts`). Admin marks paid with
  a reference number — this is the audit trail, don't skip it.

## Conventions

- Server Components by default; `"use client"` only where state/events need
  it (forms, cart widget).
- Validate every API route body with `zod` (see existing routes for the
  pattern) before touching Prisma.
- Money: `Decimal` in the DB, `Number(...)` at the read boundary for display,
  never float math on money inside a transaction.
- Every list endpoint that can grow unbounded (products, orders) is paginated
  — follow the pattern in `src/app/api/products/route.ts`.

## What NOT to do

- Don't add Supabase, Firebase, PlanetScale or any hosted DB — MySQL on this
  project's own cPanel hosting only.
- Don't copy Temu's logo, wordmark, exact color values, or marketing copy.
- Don't invent a new auth/role system — extend the existing `Role` enum and
  middleware instead of adding a parallel permission layer.
