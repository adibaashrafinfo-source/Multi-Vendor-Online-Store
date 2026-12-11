import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCart, summariseCart } from "@/lib/cart";
import { isDemoMode, demoCategories, DEMO_NOTICE } from "@/lib/demo";

/**
 * Global sticky header — design/layout-spec.md section 1.
 *
 *   Row 1: wordmark (left) · search (center, full-width on mobile) ·
 *          account + cart-with-badge (right)
 *   Row 2: top-level category links + "Sell on our platform"  (desktop only)
 *
 * Server Component (CLAUDE.md: Server Components by default) — nothing here
 * needs state or events; search is a plain GET form so it works without JS.
 * All styling comes from the CSS variables in src/app/globals.css; no colors,
 * sizes or spacing are set inline.
 */

// TODO(brand): placeholder text wordmark until a real logo asset exists.
// Replace here, in src/app/layout.tsx metadata, and in CLAUDE.md's heading.
const WORDMARK = "Your Marketplace";

type HeaderCategory = { id: string; name: string; slug: string };

/**
 * Top-level categories for row 2, read from the Category table
 * (prisma/schema.prisma is the source of truth — no hardcoded nav list).
 *
 * The header is site-wide chrome, so a failed category query must not take
 * every route down with it: we log and fall back to an empty nav row.
 */
async function getTopLevelCategories(): Promise<HeaderCategory[]> {
  if (isDemoMode) {
    return [...demoCategories].sort((a, b) => a.name.localeCompare(b.name));
  }
  try {
    return await prisma.category.findMany({
      where: { parentId: null },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
      take: 12,
    });
  } catch (error) {
    console.error("[Header] category query failed:", error);
    return [];
  }
}

export default async function Header() {
  const categories = await getTopLevelCategories();

  // Live item count from the cookie-backed cart. Reading the cookie makes
  // every route that renders the header dynamic — unavoidable for a per-user
  // badge, and the storefront pages were already force-dynamic.
  const cartCount = summariseCart(await getCart()).itemCount;

  return (
    <header className="site-header">
      {isDemoMode && <p className="preview-banner">{DEMO_NOTICE}</p>}
      <div className="site-header__row container">
        <Link href="/" className="site-header__wordmark">
          {WORDMARK}
          <span className="site-header__wordmark-accent">.</span>
        </Link>

        {/* TODO(search): /search route is not built yet — see build-prompts.md */}
        <form className="site-header__search" action="/search" method="get" role="search">
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <input
            id="site-search"
            className="site-header__search-input"
            type="search"
            name="q"
            placeholder="Search products, brands and categories"
            autoComplete="off"
          />
          <button type="submit" className="site-header__search-button">
            <SearchIcon />
            <span className="sr-only">Search</span>
          </button>
        </form>

        <nav className="site-header__actions" aria-label="Account and cart">
          <Link href="/login" className="site-header__action">
            <AccountIcon />
            <span className="site-header__action-label">Account</span>
          </Link>

          <Link href="/cart" className="site-header__action site-header__cart">
            <CartIcon />
            <span className="site-header__action-label">Cart</span>
            {cartCount > 0 && (
              <span className="site-header__cart-badge" aria-hidden="true">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
            <span className="sr-only">{cartCount} items in cart</span>
          </Link>
        </nav>
      </div>

      <div className="site-header__categories">
        <div className="site-header__categories-inner container">
          <nav aria-label="Categories" className="site-header__category-list">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="site-header__category-link"
              >
                {category.name}
              </Link>
            ))}
          </nav>
          <Link href="/vendor/apply" className="site-header__sell">
            Sell on our platform
          </Link>
        </div>
      </div>
    </header>
  );
}

/* Inline SVGs — no icon package added (CLAUDE.md: don't add dependencies).
   They inherit the header's text color via currentColor. */

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m16.5 16.5 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
      <path
        d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 4h2.2l2.3 11.2A2 2 0 0 0 9.46 17h8.2a2 2 0 0 0 1.96-1.6L21 8H6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="20" r="1.5" fill="currentColor" />
      <circle cx="18" cy="20" r="1.5" fill="currentColor" />
    </svg>
  );
}
