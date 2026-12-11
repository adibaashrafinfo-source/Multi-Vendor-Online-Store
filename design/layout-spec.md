# Layout Spec — Deal-Driven Marketplace Pattern

This describes the generic deal-marketplace UX pattern (grid + countdown +
gamification) used by Temu, AliExpress, Shein and most discount
marketplaces. It is a structural pattern, not anyone's specific brand asset.
Build it with the colors and type in `design-tokens.json` (orange/black),
your own logo, and your own copy.

## 1. Header (sticky)

- Row 1: logo (left) · search bar (center, full-width on mobile) · account
  icon · cart icon with item-count badge (right)
- Row 2 (desktop only): horizontal category links + "Sell on our platform"
  link (right-aligned)

## 2. Homepage

1. **Hero banner carousel** — 3–5 slides, auto-rotate, promotional deals
2. **"Flash Deals" strip** — horizontal-scroll row of product cards, each with:
   - deal badge (`-XX%`) top-left corner of image
   - a shared countdown timer header above the row ("Ends in 02:14:33")
   - price now (brand primary, bold) + price was (strikethrough, secondary)
3. **Category icon strip** — circular icons, horizontal scroll, label under each
4. **"Shop by category" grid** — 2–3 rows of category tiles with image + name
5. **Main product grid** — infinite scroll, 2 cols mobile / 4–6 cols desktop,
   each card: image, deal badge if discounted, title (2-line clamp), price
   now/was, star rating + review count, vendor name (small, secondary text)
6. **Footer** — trust badges (secure payment, buyer protection copy of your
   own wording), payment method icons (bKash/Nagad/COD), links (About,
   Become a Vendor, Terms, Contact)

Optional gamification (only if the client wants it): a one-time entrance
modal (spin wheel / coupon reveal) on first visit per session, dismissible,
never blocking checkout.

## 3. Product detail page

- Left: image gallery (main image + thumbnail strip below/beside)
- Right, top to bottom:
  - title
  - rating stars + review count (click scrolls to reviews section)
  - price now (large, brand primary) + price was (strikethrough) + deal badge
  - vendor name + link to vendor's store page
  - variant selectors if applicable (color/size as pill buttons)
  - quantity stepper
  - two buttons: "Add to Cart" (outline, brand color) + "Buy Now" (filled,
    brand color) side by side
  - delivery estimate line ("Delivery in 3–5 days via Steadfast")
  - collapsible sections below: Description, Specifications, Reviews (with
    photo thumbnails if any), Vendor's other products (carousel)

## 4. Cart

- Line items **grouped by vendor** under a "Ships from: <Store Name>"
  sub-header, each group shows its own subtotal
- Per-item: thumbnail, title, variant, unit price, qty stepper, remove link
- Coupon code input (if used)
- Sticky bottom bar (mobile) / right sidebar (desktop): subtotal, delivery
  estimate, "Proceed to Checkout" button (filled, brand color)

## 5. Checkout

- Step 1: shipping address form (name, phone, full address, optional saved
  addresses for logged-in users)
- Step 2: payment method — radio cards: bKash / Nagad / Cash on Delivery
- Order summary (collapsed accordion on mobile, always-visible sidebar on
  desktop): item list grouped by vendor again, subtotal, delivery fee, total
- Sticky "Place Order" button (filled, brand color), full width on mobile

## 6. Order confirmation / tracking

- Confirmation screen: order number, estimated delivery, "Track Order" CTA
- Order history list (logged-in customer): order #, date, total, status
  badge (color-coded: processing = warning, shipped = brand primary,
  delivered = success, cancelled = danger)

## 7. Vendor dashboard (`/vendor/dashboard`)

- Left sidebar nav: Overview, Products, Orders, Payouts, Store Settings
- Top of Overview: 3–4 metric cards (Sales today, Pending orders, Payout
  due, Store rating)
- Content area: tables (sortable columns, pagination) — never dense forms on
  the overview page itself

## 8. Admin panel (`/admin`)

- Left sidebar nav: Dashboard, Vendors, Products, Orders, Payouts, Reports,
  Settings
- Vendors page: approval queue as a table, Approve/Reject buttons inline per
  row, commission % editable inline per vendor
- Dashboard: platform-wide metric cards (GMV, orders today, active vendors,
  pending payouts) + a simple sales-over-time chart

## Color usage rule

Brand primary (orange) = calls to action, prices, active states, deal
badges. Black = headers, primary text, the countdown timer block (for
contrast against orange CTAs — never orange-on-orange). Everything else
(surfaces, borders, secondary text) stays neutral so the orange reads as an
accent, not wallpaper.
