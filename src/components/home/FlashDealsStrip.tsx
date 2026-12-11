import type { ProductCardData } from "@/lib/products";
import ProductCard from "./ProductCard";
import CountdownTimer from "./CountdownTimer";

/**
 * Flash Deals strip — layout-spec.md section 2.2.
 * Horizontal-scroll row of cards under one shared countdown header.
 * The countdown itself is the only client-side piece.
 */
export default function FlashDealsStrip({
  products,
  deadline,
}: {
  products: ProductCardData[];
  deadline: string;
}) {
  if (products.length === 0) return null;

  return (
    <section className="section" id="flash-deals" aria-labelledby="flash-deals-heading">
      <div className="flash__header">
        <h2 className="section__title" id="flash-deals-heading">
          Flash Deals
        </h2>
        <p className="flash__timer">
          <span className="flash__timer-label">Ends in</span>
          <CountdownTimer deadline={deadline} />
        </p>
      </div>

      <div className="flash__rail">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} variant="flash" />
        ))}
      </div>
    </section>
  );
}
