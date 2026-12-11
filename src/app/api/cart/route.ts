import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  CART_COOKIE,
  cartCookieOptions,
  demoCartFromLines,
  findCartById,
  summariseCart,
} from "@/lib/cart";
import {
  isDemoMode,
  DEMO_CART_COOKIE,
  demoProductById,
  parseDemoCart,
  serialiseDemoCart,
  type DemoCartLine,
} from "@/lib/demo";

/**
 * Cart API — cookie-stored cart id, rows in MySQL.
 *
 *   GET    current cart
 *   POST   add item        { productId, quantity }
 *   PATCH  update quantity { productId, quantity }  (0 removes the line)
 *   DELETE remove item     { productId }
 *
 * Every body is validated with zod before Prisma is touched (CLAUDE.md).
 * Quantities are checked against Product.stock here as well as at checkout —
 * this is a convenience guard, the authoritative one is in /api/checkout
 * inside the transaction.
 */

const addSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(999).default(1),
});

const patchSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(999),
});

const deleteSchema = z.object({ productId: z.string().min(1) });

function cartIdFrom(req: NextRequest): string | undefined {
  return req.cookies.get(CART_COOKIE)?.value;
}

/** Serialises to a shape the client can render without knowing about Decimal. */
async function cartPayload(cartId: string | undefined) {
  const cart = cartId ? await findCartById(cartId) : null;
  const totals = summariseCart(cart);
  return { cartId: cart?.id ?? null, ...totals };
}

// ---------------------------------------------------------------------------
// Preview mode (no DATABASE_URL): the whole cart lives in a cookie.
// ---------------------------------------------------------------------------

function demoLines(req: NextRequest): DemoCartLine[] {
  return parseDemoCart(req.cookies.get(DEMO_CART_COOKIE)?.value);
}

function demoResponse(lines: DemoCartLine[], status = 200) {
  const res = NextResponse.json(
    { cartId: lines.length ? "demo" : null, ...summariseCart(demoCartFromLines(lines)) },
    { status }
  );
  res.cookies.set(DEMO_CART_COOKIE, serialiseDemoCart(lines), cartCookieOptions);
  return res;
}

function demoSetQuantity(req: NextRequest, productId: string, quantity: number, add: boolean) {
  const product = demoProductById(productId);
  if (!product) {
    return NextResponse.json({ error: "Product is not available" }, { status: 404 });
  }
  const lines = demoLines(req);
  const line = lines.find((l) => l.productId === productId);
  const nextQty = add ? (line?.quantity ?? 0) + quantity : quantity;
  if (nextQty > product.stock) {
    return NextResponse.json(
      { error: `Only ${product.stock} left in stock`, stock: product.stock },
      { status: 409 }
    );
  }
  const rest = lines.filter((l) => l.productId !== productId);
  return demoResponse(nextQty > 0 ? [...rest, { productId, quantity: nextQty }] : rest);
}

export async function GET(req: NextRequest) {
  if (isDemoMode) return demoResponse(demoLines(req));
  return NextResponse.json(await cartPayload(cartIdFrom(req)));
}

export async function POST(req: NextRequest) {
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { productId, quantity } = parsed.data;
  if (isDemoMode) return demoSetQuantity(req, productId, quantity, true);

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Product is not available" }, { status: 404 });
  }

  // Reuse the cookie's cart only if it still exists; a stale id must not 500.
  const existingId = cartIdFrom(req);
  const existing = existingId ? await prisma.cart.findUnique({ where: { id: existingId } }) : null;
  const cart = existing ?? (await prisma.cart.create({ data: {} }));

  const line = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  const nextQty = (line?.quantity ?? 0) + quantity;

  if (nextQty > product.stock) {
    return NextResponse.json(
      { error: `Only ${product.stock} left in stock`, stock: product.stock },
      { status: 409 }
    );
  }

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    update: { quantity: nextQty },
    create: { cartId: cart.id, productId, quantity },
  });
  await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } });

  const res = NextResponse.json(await cartPayload(cart.id));
  res.cookies.set(CART_COOKIE, cart.id, cartCookieOptions);
  return res;
}

export async function PATCH(req: NextRequest) {
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { productId, quantity } = parsed.data;
  if (isDemoMode) return demoSetQuantity(req, productId, quantity, false);

  const cartId = cartIdFrom(req);
  if (!cartId) return NextResponse.json({ error: "No cart" }, { status: 404 });

  const line = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId, productId } },
    include: { product: { select: { stock: true, title: true } } },
  });
  if (!line) return NextResponse.json({ error: "Item not in cart" }, { status: 404 });

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id: line.id } });
  } else {
    if (quantity > line.product.stock) {
      return NextResponse.json(
        { error: `Only ${line.product.stock} left in stock`, stock: line.product.stock },
        { status: 409 }
      );
    }
    await prisma.cartItem.update({ where: { id: line.id }, data: { quantity } });
  }

  return NextResponse.json(await cartPayload(cartId));
}

export async function DELETE(req: NextRequest) {
  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (isDemoMode) return demoSetQuantity(req, parsed.data.productId, 0, false);

  const cartId = cartIdFrom(req);
  if (!cartId) return NextResponse.json({ error: "No cart" }, { status: 404 });

  await prisma.cartItem.deleteMany({ where: { cartId, productId: parsed.data.productId } });
  return NextResponse.json(await cartPayload(cartId));
}

