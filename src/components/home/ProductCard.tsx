import Link from "next/link";
import type { ProductCardData } from "@/lib/products";

/**
 * One product tile. Shared by FlashDealsStrip and ProductGrid so the deal
 * badge pattern (design-tokens.json -> components.dealBadge) is identical in
 * both places. Purely presentational: no server-only imports, so a client
 * component may render it too.
 */
export default function ProductCard({
  product,
  variant = "grid",
}: {
  product: ProductCardData;
  variant?: "grid" | "flash";
}) {
  const { discountPct, compareAtPrice } = product;

  return (
    <Link
      href={`/product/${product.slug}`}
      className={`pcard${variant === "flash" ? " pcard--flash" : ""}`}
    >
      <div className="pcard__media">
        <img src={product.imageUrl} alt={product.title} loading="lazy" />
        {discountPct !== null && (
          <span className="pcard__deal-badge">-{discountPct}%</span>
        )}
      </div>

      <div className="pcard__body">
        <h3 className="pcard__title">{product.title}</h3>

        <p className="pcard__price">
          <span className="pcard__price-now">৳{product.price.toFixed(0)}</span>
          {compareAtPrice !== null && (
            <del className="pcard__price-was">৳{compareAtPrice.toFixed(0)}</del>
          )}
        </p>

        {variant === "grid" && (
          <p className="pcard__rating">
            <Stars rating={product.rating} />
            <span className="pcard__review-count">
              {product.reviewCount > 0 ? `(${product.reviewCount})` : "No reviews yet"}
            </span>
          </p>
        )}

        {product.vendorName && <p className="pcard__vendor">{product.vendorName}</p>}
      </div>
    </Link>
  );
}

function Stars({ rating }: { rating: number | null }) {
  if (rating === null) {
    return <span className="pcard__stars pcard__stars--empty" aria-hidden="true">☆☆☆☆☆</span>;
  }
  const rounded = Math.round(rating);
  return (
    <>
      <span className="pcard__stars" aria-hidden="true">
        {"★".repeat(rounded)}
        <span className="pcard__stars--empty">{"★".repeat(5 - rounded)}</span>
      </span>
      <span className="sr-only">{rating.toFixed(1)} out of 5</span>
      <span className="pcard__rating-value">{rating.toFixed(1)}</span>
    </>
  );
}
