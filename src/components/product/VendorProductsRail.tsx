import ProductCard from "@/components/home/ProductCard";
import type { ProductCardData } from "@/lib/products";

/**
 * "Vendor's other products" carousel — layout-spec.md section 3, last item.
 * Same horizontal rail pattern as the homepage flash-deals strip, reusing the
 * shared ProductCard so the deal badge stays consistent sitewide.
 */
export default function VendorProductsRail({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) return null;

  return (
    <div className="vendor-rail">
      <div className="flash__rail">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} variant="flash" />
        ))}
      </div>
    </div>
  );
}
