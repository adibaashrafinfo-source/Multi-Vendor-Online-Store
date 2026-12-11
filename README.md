# Multi-Vendor Marketplace — Starter

Next.js 14 (App Router) + TypeScript + Prisma + MySQL. Built to run entirely
on your own cPanel hosting — no third-party database or hosted backend.

This is a **scaffold**, matching the PRD: data model, auth + role routing,
checkout with per-vendor order splitting and commission snapshot, vendor
payout batching, and vendor approval queue are wired end-to-end. Several
pages are left as clearly marked `TODO`s (admin approve/reject buttons,
product edit forms, bKash/Nagad + Steadfast/Pathao API calls) — those need
your merchant/courier API credentials before they can be finished, and are
natural next steps once this is deployed and the schema is confirmed.

## What's included

- `prisma/schema.prisma` — full data model (User/Vendor/Product/Order/OrderItem/Payout/CourierBooking/Review)
- `src/lib/auth.ts` + `src/middleware.ts` — role-based login (CUSTOMER/VENDOR/ADMIN), vendor blocked from logging in until APPROVED
- `src/app/api/checkout/route.ts` — cart → order, split per vendor, commission calculated and snapshotted per line item
- `src/app/api/admin/payouts/route.ts` — batches a vendor's delivered, unpaid order items into one Payout
- `src/app/api/vendor/apply/route.ts` + `src/app/api/admin/vendors/route.ts` — vendor self-signup → admin approval queue
- Storefront home page + product detail page, reading live from MySQL via Prisma
- `src/app/globals.css` — starter tokens, deliberately not matching Temu's palette (see note below)

## Not included yet (next steps)

- bKash/Nagad merchant API integration (checkout currently marks orders `PENDING_VERIFICATION` for manual admin confirmation — works from day one, automate once your merchant accounts are approved)
- Steadfast/Pathao courier API calls (`CourierBooking` table is ready; the actual API call is a `TODO` in checkout)
- Cart state (client-side cart component + `/api/cart` route)
- Image upload handling (`ProductImage.url` expects a path under `/public/uploads` or wherever you point it on your cPanel file space)
- Admin approve/reject buttons, product edit forms (client components — structurally trivial, left out to keep this scaffold reviewable)

## On the Temu UI question

Build your own color palette, logo and layout polish (see `globals.css` —
placeholder tokens, swap for your brand). The *pattern* (grid of deal cards,
countdown badges, flash-sale sections) is fine to reuse — it's a generic
e-commerce convention, not something only Temu uses. Copying Temu's exact
visual identity closely enough that customers could mistake this for a
Temu-affiliated site is a trade dress / passing-off risk even with a
different company name on it — worth keeping in mind as the design gets
built out.

## Local setup

```bash
npm install
cp .env.example .env          # fill in DATABASE_URL with your MySQL creds
npx prisma migrate dev --name init
npx prisma db seed             # creates admin@yourdomain.com / ChangeMe123!
npm run dev
```

## cPanel deployment

1. In cPanel → **MySQL Databases**, create a database + user, grant all privileges. Use these in `DATABASE_URL`.
2. In cPanel → **Setup Node.js App**: create an app, Node version 18+, application root = this folder, application startup file = `node_modules/next/dist/bin/next` is NOT used — instead set the startup file to a small `server.js` (ask if you want this generated) that calls `next start`, or use `npm run start` as the app's start command if your cPanel's Node selector supports custom start commands.
3. Upload the project (Git push, or zip + extract via File Manager) into the app's folder.
4. From the cPanel Node.js app's "Run NPM Install" button (or SSH if available): `npm install`, `npx prisma generate`, `npx prisma migrate deploy`.
5. Set environment variables in the cPanel Node app's **Environment Variables** panel (same keys as `.env.example`) — don't rely on the `.env` file being read in production; cPanel's Node selector injects its own env.
6. `npm run build`, then restart the app from cPanel.
7. Point your domain to the Node app (cPanel does this automatically via a proxy on most setups).

## Change the brand name

Replace every `TODO: replace with your brand name` in `src/app/layout.tsx`
and `src/app/page.tsx`, and swap the CSS variables in `src/app/globals.css`.
