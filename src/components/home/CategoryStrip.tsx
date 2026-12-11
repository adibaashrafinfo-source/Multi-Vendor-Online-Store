import Link from "next/link";

export type CategoryStripItem = { id: string; name: string; slug: string };

/**
 * Category icon strip — layout-spec.md section 2.3.
 * Circular icons, horizontal scroll, label under each.
 *
 * TODO(content): Category has no icon/image field in prisma/schema.prisma,
 * so each disc shows the category's initial on a brand tint. Add
 * Category.iconUrl and render an <img> here once icons are available.
 */
export default function CategoryStrip({ categories }: { categories: CategoryStripItem[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="section" aria-labelledby="category-strip-heading">
      <h2 className="sr-only" id="category-strip-heading">
        Browse categories
      </h2>
      <nav className="catstrip">
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="catstrip__item">
            <span className="catstrip__disc" aria-hidden="true">
              {c.name.charAt(0).toUpperCase()}
            </span>
            <span className="catstrip__label">{c.name}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
