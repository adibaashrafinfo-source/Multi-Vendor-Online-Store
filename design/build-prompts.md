# Build Prompts — paste into Claude Code, one at a time, in order

Each prompt assumes CLAUDE.md, prisma/schema.prisma, design-tokens.json and
layout-spec.md already exist in the repo (they do, in this scaffold) and
that Claude Code reads CLAUDE.md automatically at session start. Run
`npm install && npx prisma migrate dev && npm run dev` once before prompt 1.

---

### Prompt 1 — Brand theme + global layout

```
Read design/design-tokens.json and design/layout-spec.md section "Header".
Rewrite src/app/globals.css to define every token as a CSS custom property
(--color-brand-primary, --color-brand-black, --font-size-*, --space-*,
--radius-*) exactly as named in design-tokens.json, replacing the current
placeholder values. Then build the sticky header component described in
layout-spec.md section 1 (logo left, search bar center, account + cart icons
right, category links row below on desktop) as src/components/Header.tsx,
using only the CSS variables you just defined. Use a placeholder logo
(wordmark text in the brand font, not an image) until a real logo exists.
```

### Prompt 2 — Homepage sections

```
Read design/layout-spec.md section 2 (Homepage). Build each numbered
section as its own component under src/components/home/: HeroCarousel,
FlashDealsStrip (with a shared countdown timer — compute remaining time
client-side from a deadline prop, update every second), CategoryStrip,
CategoryGrid, ProductGrid (reuse the existing query in src/app/page.tsx),
Footer. Wire them into src/app/page.tsx in the order listed in the spec.
Flash deal cards and the main grid should both show the deal badge pattern
from design-tokens.json's "dealBadge" component token whenever
compareAtPrice is set on a product.
```

### Prompt 3 — Product detail page UI

```
Read design/layout-spec.md section 3. Rebuild src/app/product/[slug]/page.tsx
to match: image gallery with thumbnail strip, rating summary, price now/was
with deal badge, vendor name linking to a vendor store page (route doesn't
need to exist yet, just the link), variant selector as pill buttons IF the
product has variants (skip gracefully if not — don't block on variants not
being in the schema yet, just leave a clearly marked TODO comment), quantity
stepper, Add to Cart + Buy Now buttons, delivery estimate line, and
collapsible Description/Specifications/Reviews sections. Make Add to Cart a
client component that calls a (to be built) /api/cart route — stub that
call for now with a console.log and a TODO comment.
```

### Prompt 4 — Cart + checkout flow

```
Build src/app/api/cart/route.ts (GET current cart, POST add item, PATCH
update qty, DELETE remove item) backed by a cookie-stored cart id + a new
Cart/CartItem pair of Prisma models (add these to prisma/schema.prisma
first, run a migration). Then build src/app/cart/page.tsx per
design/layout-spec.md section 4 (grouped by vendor, per-vendor subtotal,
sticky checkout button) and src/app/checkout/page.tsx per section 5
(shipping form, payment method radio cards, order summary), posting to the
existing src/app/api/checkout/route.ts — adapt that route's input shape if
needed to read from the Cart instead of a raw items array in the request
body, but keep its commission-splitting logic unchanged.
```

### Prompt 5 — Vendor dashboard UI

```
Read design/layout-spec.md section 7. Rebuild src/app/vendor/dashboard/page.tsx
with the sidebar nav layout described (Overview, Products, Orders, Payouts,
Store Settings as separate routes under src/app/vendor/) and metric cards
at the top of Overview (sales today, pending orders, payout due, store
rating — compute from existing Prisma queries, store rating from an average
of Review.rating across this vendor's products). Build src/app/vendor/products/page.tsx
as a table with an "Add product" button linking to a form that POSTs to the
existing src/app/api/products/route.ts (finish wiring session.vendorId into
that route's POST handler, which is currently a stub).
```

### Prompt 6 — Admin panel UI

```
Read design/layout-spec.md section 8. Build src/app/admin/dashboard/page.tsx
with the sidebar nav and platform-wide metric cards (GMV, orders today,
active vendors, pending payouts). Add Approve/Reject buttons (client
component, PATCHing the existing src/app/api/admin/vendors/route.ts) to
src/app/admin/vendors/page.tsx, and an inline-editable commission % field
per vendor row. Build src/app/admin/payouts/page.tsx listing vendors with
an outstanding unpaid balance and a "Create payout" button calling the
existing src/app/api/admin/payouts/route.ts POST, plus a "Mark paid" action
(with a reference-number input) calling its PATCH.
```

### Prompt 7 — Polish pass

```
Review every page built so far against design/design-tokens.json: flag any
hardcoded hex color, font size, or spacing value that should instead use a
CSS variable, and fix them. Check color.brand.primary isn't used as a large
background fill anywhere (per the "Color usage rule" at the end of
layout-spec.md) — it should read as an accent, not wallpaper. Run through
layout-spec.md one more time section by section and list anything still
missing.
```

---

## Notes for whoever runs these

- Run prompts in order — later ones assume earlier components exist.
- Each prompt is sized for one focused Claude Code session, not the whole
  build. Expect to iterate within a prompt (follow-up corrections) before
  moving to the next one.
- bKash/Nagad and Steadfast/Pathao API wiring are intentionally left out of
  this list — add a prompt for each once those merchant/courier credentials
  are in hand; until then the manual-verification flow in
  `src/app/api/checkout/route.ts` works for taking real orders.
