import Link from "next/link";

export type CategoryTile = {
  id: string;
  name: string;
  slug: string;
  /** Borrowed from the category's newest product — see TODO below. */
  imageUrl: string | null;
  productCount: number;
};

/**
 * "Shop by category" grid — layout-spec.md section 2.4.
 *
 * TODO(content): Category has no imageUrl field in prisma/schema.prisma. Each
 * tile currently borrows the newest product image in that category, falling
 * back to an initial disc when the category is empty. Add Category.imageUrl
 * for art-directed tiles.
 */
export default function CategoryGrid({ categories }: { categories: CategoryTile[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="section" aria-labelledby="category-grid-heading">
      <h2 className="section__title" id="category-grid-heading">
        Shop by category
      </h2>
      <div className="cattiles">
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="cattile">
            <div className="cattile__media">
              {c.imageUrl ? (
                <img src={c.imageUrl} alt="" loading="lazy" />
              ) : (
                <span className="cattile__fallback" aria-hidden="true">
                  {c.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="cattile__body">
              <span className="cattile__name">{c.name}</span>
              <span className="cattile__count">
                {c.productCount === 1 ? "1 item" : `${c.productCount} items`}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
