"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toProductCard, type ProductCardData, PRODUCTS_PAGE_SIZE } from "@/lib/products";
import ProductCard from "./ProductCard";

/**
 * Main product grid — layout-spec.md section 2.5.
 * 2 columns on mobile, 4–6 on desktop (see globals.css), infinite scroll.
 *
 * Page 1 is rendered on the server and handed in as `initialProducts`; later
 * pages come from /api/products, which follows the pagination pattern in
 * CLAUDE.md. Money arrives as a JSON string and is normalised through
 * toProductCard, exactly as the server query is.
 */
/** How far below the fold to start loading the next page. */
const PREFETCH_MARGIN = "400px";

export default function ProductGrid({
  initialProducts,
}: {
  initialProducts: ProductCardData[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(initialProducts.length < PRODUCTS_PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const seen = useRef(new Set(initialProducts.map((p) => p.id)));

  const loadMore = useCallback(async () => {
    if (loading || done) return;
    setLoading(true);
    setError(null);
    try {
      const next = page + 1;
      const res = await fetch(`/api/products?page=${next}`);
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      const incoming: ProductCardData[] = (data.products ?? []).map(toProductCard);

      // Guard against duplicates if a product shifts page between requests.
      const fresh = incoming.filter((p) => !seen.current.has(p.id));
      fresh.forEach((p) => seen.current.add(p.id));

      setProducts((prev) => [...prev, ...fresh]);
      setPage(next);
      if (incoming.length < PRODUCTS_PAGE_SIZE) setDone(true);
    } catch (e) {
      setError("Could not load more products.");
    } finally {
      setLoading(false);
    }
  }, [loading, done, page]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || done) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      // Prefetch distance, not a design value — deliberately not a token.
      { rootMargin: PREFETCH_MARGIN }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, done]);

  return (
    <section className="section" id="main-grid" aria-labelledby="main-grid-heading">
      <h2 className="section__title" id="main-grid-heading">
        Today&rsquo;s picks
      </h2>

      {products.length === 0 ? (
        <p className="empty-note">No products are listed yet. Check back soon.</p>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <div ref={sentinelRef} className="grid__sentinel" aria-hidden="true" />

      <p className="grid__status" role="status" aria-live="polite">
        {loading && "Loading more products…"}
        {error && (
          <>
            {error}{" "}
            <button type="button" className="btn btn--text" onClick={loadMore}>
              Retry
            </button>
          </>
        )}
        {done && !loading && products.length > 0 && "You have reached the end."}
      </p>
    </section>
  );
}
