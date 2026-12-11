import type { Prisma } from "@prisma/client";

/**
 * Shared product-card shape used by both the homepage server query and the
 * /api/products pagination endpoint, so a card looks identical whether it
 * arrived with the first render or with an infinite-scroll page.
 */

export const productCardInclude = {
  images: { take: 1, orderBy: { sortOrder: "asc" } },
  vendor: { select: { storeName: true } },
  reviews: { select: { rating: true } },
} satisfies Prisma.ProductInclude;

export const PLACEHOLDER_IMAGE = "/uploads/placeholder.png";

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  /** Money crosses the boundary as Number for display only (CLAUDE.md). */
  price: number;
  compareAtPrice: number | null;
  /** Rounded whole percent, e.g. 42 -> badge reads "-42%". Null when not discounted. */
  discountPct: number | null;
  imageUrl: string;
  vendorName: string;
  rating: number | null;
  reviewCount: number;
};

/** Loose input: Prisma Decimal on the server, JSON string over the wire. */
type RawProduct = {
  id: string;
  slug: string;
  title: string;
  price: unknown;
  compareAtPrice?: unknown;
  images?: { url: string }[] | null;
  vendor?: { storeName: string } | null;
  reviews?: { rating: number }[] | null;
};

export function toProductCard(p: RawProduct): ProductCardData {
  // Decimal | string | number -> Number, once, at the read boundary.
  const price = Number(p.price);
  const rawCompare =
    p.compareAtPrice === null || p.compareAtPrice === undefined
      ? null
      : Number(p.compareAtPrice);

  // Only treat it as a deal when it is actually higher than the live price.
  const compareAtPrice = rawCompare !== null && rawCompare > price ? rawCompare : null;
  const discountPct =
    compareAtPrice !== null
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : null;

  const reviews = p.reviews ?? [];
  const reviewCount = reviews.length;
  const rating =
    reviewCount > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount : null;

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price,
    compareAtPrice,
    discountPct,
    imageUrl: p.images?.[0]?.url || PLACEHOLDER_IMAGE,
    vendorName: p.vendor?.storeName ?? "",
    rating,
    reviewCount,
  };
}

export const PRODUCTS_PAGE_SIZE = 24;
