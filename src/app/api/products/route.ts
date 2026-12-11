import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { productCardInclude, PRODUCTS_PAGE_SIZE } from "@/lib/products";
import { getSessionVendor } from "@/lib/vendor";
import { isDemoMode, demoProductPage } from "@/lib/demo";

// GET /api/products?category=&q=&page=  -> storefront product grid
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || undefined;
  const q = searchParams.get("q") || undefined;
  const page = Number(searchParams.get("page") || "1");
  const pageSize = PRODUCTS_PAGE_SIZE;

  if (isDemoMode) {
    const products = demoProductPage({ category, q, page, pageSize });
    return NextResponse.json({ products, page, pageSize });
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(category ? { category: { slug: category } } : {}),
      ...(q ? { title: { contains: q } } : {}),
    },
    include: productCardInclude,
    skip: (page - 1) * pageSize,
    take: pageSize,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products, page, pageSize });
}

/**
 * ProductImage.url is VARCHAR(191) (Prisma's MySQL default for String), so the
 * length is checked here rather than letting Prisma fail with P2000. Either an
 * absolute http(s) URL or a root-relative path is accepted: every image this
 * app serves today is a root-relative /uploads/... path, so url-only
 * validation would reject the app's own format.
 */
const imageRef = z
  .string()
  .trim()
  .min(1)
  .max(191, "Image URL must be 191 characters or fewer")
  .refine((v) => /^https?:\/\/\S+$/.test(v) || /^\/[^\s?#]*$/.test(v), {
    message: "Use an absolute http(s) URL or a root-relative path such as /uploads/photos/item.webp",
  });

// Money arrives as a Number from the client but is only ever handed to Prisma
// as a fixed 2-decimal string, so no float ever reaches the Decimal column.
const money = z
  .number()
  .positive()
  .max(99999999.99, "Price is too large for the price column")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
    message: "Price can have at most 2 decimal places",
  });

const createProductSchema = z
  .object({
    title: z.string().trim().min(3).max(191),
    description: z.string().trim().min(10),
    price: money,
    compareAtPrice: money.optional(),
    stock: z.number().int().min(0),
    categoryId: z.string().trim().min(1).optional(),
    images: z.array(imageRef).min(1).max(8),
  })
  .refine((v) => v.compareAtPrice === undefined || v.compareAtPrice > v.price, {
    message: "The was-price must be higher than the price",
    path: ["compareAtPrice"],
  });

/** "Cotton Panjabi" -> "cotton-panjabi-k3x9f1" (Product.slug is unique). */
function slugify(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || "product"}-${suffix}`;
}

// POST /api/products -> vendor creates a product (vendorId comes from the
// session, never from the body).
export async function POST(req: NextRequest) {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) {
    // 401 when we do not know who this is, 403 when we do but they may not list.
    const status = reason === "UNAUTHENTICATED" ? 401 : 403;
    const error =
      reason === "UNAUTHENTICATED"
        ? "Sign in to your vendor account to add products."
        : reason === "NOT_A_VENDOR"
          ? "This account has no vendor store."
          : "Your store is not approved yet, so it cannot list products.";
    return NextResponse.json({ error }, { status });
  }

  const body = await req.json().catch(() => null);
  if (body === null) {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  // A categoryId from the client is just an id — confirm it exists before use.
  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } });
    if (!category) {
      return NextResponse.json(
        { error: { fieldErrors: { categoryId: ["That category no longer exists."] } } },
        { status: 400 },
      );
    }
  }

  const product = await prisma.product.create({
    data: {
      vendorId: vendor.id,
      categoryId: data.categoryId ?? null,
      title: data.title,
      slug: slugify(data.title),
      description: data.description,
      price: data.price.toFixed(2),
      compareAtPrice: data.compareAtPrice === undefined ? null : data.compareAtPrice.toFixed(2),
      stock: data.stock,
      images: {
        create: data.images.map((url, sortOrder) => ({ url, sortOrder })),
      },
    },
    select: { id: true, slug: true, title: true },
  });

  return NextResponse.json({ product }, { status: 201 });
}
