import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { toMinor } from "@/lib/money";
import type { DiscountType } from "@prisma/client";
import {
  isDemoMode,
  DEMO_CART_COOKIE,
  demoProductById,
  parseDemoCart,
  type DemoCartLine,
} from "@/lib/demo";

/**
 * Cookie-backed cart. The browser stores only the cart id; quantities,
 * prices and the applied coupon all live in MySQL.
 */

export const CART_COOKIE = "cartId";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const cartCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: CART_COOKIE_MAX_AGE,
  secure: process.env.NODE_ENV === "production",
};

export const cartInclude = {
  coupon: true,
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      product: {
        include: {
          vendor: { select: { id: true, storeName: true, storeSlug: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
      },
    },
  },
} as const;

export type CartWithItems = NonNullable<
  Awaited<ReturnType<typeof findCartById>>
>;

export function findCartById(cartId: string) {
  return prisma.cart.findUnique({ where: { id: cartId }, include: cartInclude });
}

/**
 * Preview mode (no DATABASE_URL): builds a cart-shaped object from the demo
 * cookie so summariseCart() and the cart/checkout pages work unchanged.
 */
export function demoCartFromLines(lines: DemoCartLine[]): CartWithItems | null {
  if (lines.length === 0) return null;
  const now = new Date();
  const items = lines.flatMap((line) => {
    const product = demoProductById(line.productId);
    if (!product) return [];
    return [
      {
        id: `demo-line-${product.id}`,
        cartId: "demo",
        productId: product.id,
        quantity: Math.min(line.quantity, product.stock),
        createdAt: now,
        product: { ...product, images: product.images.slice(0, 1) },
      },
    ];
  });
  return {
    id: "demo",
    couponId: null,
    coupon: null,
    createdAt: now,
    updatedAt: now,
    items,
  } as unknown as CartWithItems;
}

/** Reads the cart named by the cookie. Never creates one. */
export async function getCart(): Promise<CartWithItems | null> {
  if (isDemoMode) {
    return demoCartFromLines(parseDemoCart(cookies().get(DEMO_CART_COOKIE)?.value));
  }
  const cartId = cookies().get(CART_COOKIE)?.value;
  if (!cartId) return null;
  return findCartById(cartId);
}

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------

export type CartLine = {
  itemId: string;
  productId: string;
  slug: string;
  title: string;
  imageUrl: string | null;
  quantity: number;
  stock: number;
  unitPriceMinor: number;
  compareAtMinor: number | null;
  lineTotalMinor: number;
};

export type VendorGroup = {
  vendorId: string;
  storeName: string;
  storeSlug: string;
  lines: CartLine[];
  subtotalMinor: number;
};

export type CartTotals = {
  groups: VendorGroup[];
  itemCount: number;
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
  couponCode: string | null;
};

/**
 * Groups a cart by vendor (layout-spec.md section 4: "Ships from: <Store>"
 * with its own subtotal) and totals it in minor units.
 */
export function summariseCart(cart: CartWithItems | null): CartTotals {
  const groups = new Map<string, VendorGroup>();
  let subtotalMinor = 0;
  let itemCount = 0;

  for (const item of cart?.items ?? []) {
    const p = item.product;
    if (!p.isActive) continue;

    const unitPriceMinor = toMinor(p.price);
    const lineTotalMinor = unitPriceMinor * item.quantity;
    const rawCompare = p.compareAtPrice === null ? null : toMinor(p.compareAtPrice);

    subtotalMinor += lineTotalMinor;
    itemCount += item.quantity;

    const group = groups.get(p.vendorId) ?? {
      vendorId: p.vendorId,
      storeName: p.vendor.storeName,
      storeSlug: p.vendor.storeSlug,
      lines: [],
      subtotalMinor: 0,
    };
    group.lines.push({
      itemId: item.id,
      productId: p.id,
      slug: p.slug,
      title: p.title,
      imageUrl: p.images[0]?.url ?? null,
      quantity: item.quantity,
      stock: p.stock,
      unitPriceMinor,
      compareAtMinor: rawCompare !== null && rawCompare > unitPriceMinor ? rawCompare : null,
      lineTotalMinor,
    });
    group.subtotalMinor += lineTotalMinor;
    groups.set(p.vendorId, group);
  }

  const discountMinor = cart?.coupon
    ? discountForSubtotal(cart.coupon, subtotalMinor).discountMinor
    : 0;

  // TODO(courier): flat zero until the Steadfast/Pathao rate card by district
  // is wired. /api/checkout computes the same figure.
  const deliveryFeeMinor = 0;

  return {
    groups: [...groups.values()],
    itemCount,
    subtotalMinor,
    discountMinor,
    deliveryFeeMinor,
    totalMinor: subtotalMinor - discountMinor + deliveryFeeMinor,
    couponCode: discountMinor > 0 ? cart?.coupon?.code ?? null : null,
  };
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

export type CouponLike = {
  discountType: DiscountType;
  value: unknown;
  minSubtotal: unknown | null;
  maxDiscount: unknown | null;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type CouponCheck =
  | { ok: true; discountMinor: number }
  | { ok: false; reason: string; discountMinor: 0 };

/**
 * Validates a coupon against a subtotal and works out the discount, all in
 * integer minor units. Capped at the subtotal so an order can never go
 * negative. The discount is platform-funded: it never reduces a line item's
 * commission snapshot or vendorPayable.
 */
export function discountForSubtotal(
  coupon: CouponLike,
  subtotalMinor: number,
  now: Date = new Date()
): CouponCheck {
  if (!coupon.isActive) return { ok: false, reason: "This code is no longer active.", discountMinor: 0 };
  if (coupon.startsAt && now < coupon.startsAt)
    return { ok: false, reason: "This code is not active yet.", discountMinor: 0 };
  if (coupon.endsAt && now > coupon.endsAt)
    return { ok: false, reason: "This code has expired.", discountMinor: 0 };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, reason: "This code has been fully redeemed.", discountMinor: 0 };

  if (coupon.minSubtotal !== null && coupon.minSubtotal !== undefined) {
    const min = toMinor(coupon.minSubtotal);
    if (subtotalMinor < min)
      return {
        ok: false,
        reason: `Spend at least ৳${(min / 100).toFixed(0)} to use this code.`,
        discountMinor: 0,
      };
  }

  let discountMinor =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotalMinor * Number(coupon.value)) / 100)
      : toMinor(coupon.value);

  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    discountMinor = Math.min(discountMinor, toMinor(coupon.maxDiscount));
  }
  discountMinor = Math.max(0, Math.min(discountMinor, subtotalMinor));

  if (discountMinor === 0)
    return { ok: false, reason: "This code gives no discount on this order.", discountMinor: 0 };

  return { ok: true, discountMinor };
}
