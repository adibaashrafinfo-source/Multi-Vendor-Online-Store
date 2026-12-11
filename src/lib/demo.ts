/**
 * Preview / demo mode.
 *
 * When no DATABASE_URL is configured (e.g. a Vercel preview before the cPanel
 * MySQL database exists) the storefront renders from the sample catalog below
 * instead of querying Prisma, so pages load rather than erroring. Nothing in
 * this mode writes anywhere: the cart lives in a cookie and checkout is
 * disabled with a "preview only" notice.
 *
 * As soon as DATABASE_URL is set, every code path goes back to Prisma and this
 * file is unused. The final host is cPanel (see CLAUDE.md); this exists only so
 * the client can click through the design before the database is ready.
 */

export const isDemoMode = !process.env.DATABASE_URL;

/** Only used when neither DATABASE_URL nor NEXTAUTH_SECRET is set. */
export const DEMO_AUTH_SECRET = "preview-mode-has-no-accounts";

export const DEMO_NOTICE =
  "Preview only: this demo uses sample products, so orders can't be placed yet.";

export type DemoCategory = { id: string; name: string; slug: string };
export type DemoVendor = { id: string; storeName: string; storeSlug: string };
export type DemoReview = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  customer: { name: string };
};
export type DemoProduct = {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  isActive: boolean;
  createdAt: Date;
  vendorId: string;
  categoryId: string;
  vendor: DemoVendor;
  category: DemoCategory;
  images: { id: string; url: string; sortOrder: number }[];
  reviews: DemoReview[];
};

const CATEGORIES: DemoCategory[] = [
  { id: "demo-cat-electronics", name: "Electronics", slug: "electronics" },
  { id: "demo-cat-fashion", name: "Fashion", slug: "fashion" },
  { id: "demo-cat-home", name: "Home & Kitchen", slug: "home-kitchen" },
  { id: "demo-cat-beauty", name: "Beauty", slug: "beauty" },
  { id: "demo-cat-sports", name: "Sports & Fitness", slug: "sports-fitness" },
  { id: "demo-cat-groceries", name: "Groceries", slug: "groceries" },
  { id: "demo-cat-toys", name: "Toys", slug: "toys" },
  { id: "demo-cat-accessories", name: "Accessories", slug: "accessories" },
];

const VENDORS: DemoVendor[] = [
  { id: "demo-vendor-gadget", storeName: "Dhaka Gadget House", storeSlug: "dhaka-gadget-house" },
  { id: "demo-vendor-fashion", storeName: "Rongdhonu Fashion", storeSlug: "rongdhonu-fashion" },
  { id: "demo-vendor-home", storeName: "Ghor Sajano Home", storeSlug: "ghor-sajano-home" },
  { id: "demo-vendor-beauty", storeName: "Glow Care BD", storeSlug: "glow-care-bd" },
  { id: "demo-vendor-active", storeName: "Active Life Store", storeSlug: "active-life-store" },
];

// [slug, title, category slug, vendor index, price, compareAtPrice, stock]
type Row = [string, string, string, number, number, number | null, number];

const ROWS: Row[] = [
  ["wireless-earbuds-pro-with-charging-case", "Wireless Earbuds Pro with Charging Case", "electronics", 0, 2290, 3490, 40],
  ["smart-watch-with-amoled-display", "Smart Watch with AMOLED Display", "electronics", 0, 3950, 5500, 25],
  ["65w-gan-fast-charger-3-port", "65W GaN Fast Charger (3 Port)", "electronics", 0, 1890, 2600, 60],
  ["power-bank-20000mah", "Power Bank 20000mAh", "electronics", 0, 2100, 2800, 35],
  ["bluetooth-party-speaker-20w", "Bluetooth Party Speaker 20W", "electronics", 0, 2450, 3200, 18],
  ["usb-c-to-lightning-cable-2m", "USB-C to Lightning Cable 2m", "electronics", 0, 390, 600, 120],
  ["tempered-glass-screen-protector", "Tempered Glass Screen Protector", "accessories", 0, 250, 400, 200],
  ["magnetic-car-phone-mount", "Magnetic Car Phone Mount", "accessories", 0, 550, 800, 70],
  ["cotton-panjabi-slim-fit", "Cotton Panjabi Slim Fit", "fashion", 1, 1450, 1990, 45],
  ["women-s-printed-kurti-set", "Women's Printed Kurti Set", "fashion", 1, 1650, 2300, 30],
  ["denim-jacket-washed-blue", "Denim Jacket Washed Blue", "fashion", 1, 2200, null, 22],
  ["leather-belt-handmade", "Leather Belt Handmade", "accessories", 1, 850, 1200, 50],
  ["ceramic-dinner-set-18-pieces", "Ceramic Dinner Set (18 Pieces)", "home-kitchen", 2, 3200, 4200, 12],
  ["non-stick-frying-pan-24cm", "Non-Stick Frying Pan 24cm", "home-kitchen", 2, 1100, 1450, 40],
  ["electric-kettle-1-8l", "Electric Kettle 1.8L", "home-kitchen", 2, 1350, 1700, 33],
  ["memory-foam-pillow-pack-of-2", "Memory Foam Pillow (Pack of 2)", "home-kitchen", 2, 1990, 2600, 20],
  ["led-desk-lamp-dimmable", "LED Desk Lamp Dimmable", "home-kitchen", 2, 1250, null, 28],
  ["premium-basmati-rice-5kg", "Premium Basmati Rice 5kg", "groceries", 2, 980, null, 90],
  ["mixed-nuts-gift-tin-500g", "Mixed Nuts Gift Tin 500g", "groceries", 2, 1150, null, 26],
  ["vitamin-c-face-serum-30ml", "Vitamin C Face Serum 30ml", "beauty", 3, 890, 1250, 55],
  ["sunscreen-spf50-pa", "Sunscreen SPF50 PA+++", "beauty", 3, 720, null, 64],
  ["argan-hair-oil-cold-pressed", "Argan Hair Oil (Cold Pressed)", "beauty", 3, 650, 900, 48],
  ["yoga-mat-6mm-anti-slip", "Yoga Mat 6mm Anti-Slip", "sports-fitness", 4, 990, 1400, 38],
  ["adjustable-dumbbell-set-20kg", "Adjustable Dumbbell Set 20kg", "sports-fitness", 4, 4500, 5800, 10],
  ["running-shoes-mesh-upper", "Running Shoes Mesh Upper", "sports-fitness", 4, 2650, 3500, 24],
  ["insulated-water-bottle-1l", "Insulated Water Bottle 1L", "sports-fitness", 4, 790, null, 75],
  ["remote-control-racing-car", "Remote Control Racing Car", "toys", 4, 1650, 2200, 16],
  ["wooden-building-blocks-100pc", "Wooden Building Blocks (100 pcs)", "toys", 4, 1250, null, 30],
];

const REVIEWERS = ["Rahim", "Nusrat", "Tanvir", "Farzana", "Sabbir", "Mim"];
const COMMENTS = [
  "Good quality for the price. Delivery was quick.",
  "Exactly as shown in the pictures.",
  "Packaging was neat and the product works well.",
  "Worth the money, would order again.",
  null,
];

// Fixed reference date so the sample catalog renders the same on every request.
const BASE_DATE = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;

export const demoCategories: DemoCategory[] = CATEGORIES;
export const demoVendors: DemoVendor[] = VENDORS;

export const demoProducts: DemoProduct[] = ROWS.map(
  ([slug, title, categorySlug, vendorIndex, price, compareAtPrice, stock], i) => {
    const category = CATEGORIES.find((c) => c.slug === categorySlug)!;
    const vendor = VENDORS[vendorIndex];
    const id = `demo-${slug}`;
    const reviewCount = i % 4; // 0–3 reviews per product
    return {
      id,
      slug,
      title,
      description: `${title} from ${vendor.storeName}. This is a sample product shown in the preview; real descriptions, prices and stock come from the vendor once the store is live.`,
      price,
      compareAtPrice,
      stock,
      isActive: true,
      // Earlier rows are "newer", so the grid order matches the list above.
      createdAt: new Date(BASE_DATE - i * DAY),
      vendorId: vendor.id,
      categoryId: category.id,
      vendor,
      category,
      images: [0, 1, 2, 3].map((n) => ({
        id: `${id}-img-${n}`,
        url: `/uploads/photos/${slug}-${n}.webp`,
        sortOrder: n,
      })),
      reviews: Array.from({ length: reviewCount }, (_, r) => ({
        id: `${id}-review-${r}`,
        rating: 5 - ((i + r) % 2),
        comment: COMMENTS[(i + r) % COMMENTS.length],
        createdAt: new Date(BASE_DATE - (i + r + 1) * DAY),
        customer: { name: REVIEWERS[(i + r) % REVIEWERS.length] },
      })),
    };
  }
);

export function demoProductBySlug(slug: string): DemoProduct | undefined {
  return demoProducts.find((p) => p.slug === slug);
}

export function demoProductById(id: string): DemoProduct | undefined {
  return demoProducts.find((p) => p.id === id);
}

/** Same filters as GET /api/products: category slug, title search, page. */
export function demoProductPage(opts: {
  category?: string;
  q?: string;
  page: number;
  pageSize: number;
}): DemoProduct[] {
  const q = opts.q?.toLowerCase();
  return demoProducts
    .filter((p) => (opts.category ? p.category.slug === opts.category : true))
    .filter((p) => (q ? p.title.toLowerCase().includes(q) : true))
    .slice((opts.page - 1) * opts.pageSize, opts.page * opts.pageSize);
}

// ---------------------------------------------------------------------------
// Cookie cart (demo only): [{ productId, quantity }] as JSON.
// ---------------------------------------------------------------------------

export const DEMO_CART_COOKIE = "demoCart";

export type DemoCartLine = { productId: string; quantity: number };

export function parseDemoCart(raw: string | undefined): DemoCartLine[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (l): l is DemoCartLine =>
          l &&
          typeof l.productId === "string" &&
          Number.isInteger(l.quantity) &&
          l.quantity > 0 &&
          demoProductById(l.productId) !== undefined
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function serialiseDemoCart(lines: DemoCartLine[]): string {
  return JSON.stringify(lines.map(({ productId, quantity }) => ({ productId, quantity })));
}
