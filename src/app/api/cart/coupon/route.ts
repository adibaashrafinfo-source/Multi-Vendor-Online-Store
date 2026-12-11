import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { CART_COOKIE, discountForSubtotal, findCartById, summariseCart } from "@/lib/cart";
import { toMinor } from "@/lib/money";
import { isDemoMode } from "@/lib/demo";

const DEMO_COUPON_ERROR = "Coupon codes aren't available in this preview.";

/**
 * POST   apply a coupon to the current cart  { code }
 * DELETE remove the applied coupon
 *
 * The code is validated here so the cart can show a real error, and validated
 * again inside the checkout transaction — between the two, stock, totals or
 * the coupon's remaining uses may have changed.
 */

const applySchema = z.object({ code: z.string().min(1).max(64) });

export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_COUPON_ERROR }, { status: 409 });
  const parsed = applySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const code = parsed.data.code.trim().toUpperCase();

  const cartId = req.cookies.get(CART_COOKIE)?.value;
  const cart = cartId ? await findCartById(cartId) : null;
  if (!cart) return NextResponse.json({ error: "Your cart is empty" }, { status: 404 });

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon) return NextResponse.json({ error: "That code was not recognised." }, { status: 404 });

  // Validate against the subtotal as it stands right now.
  const subtotalMinor = cart.items.reduce(
    (sum, i) => (i.product.isActive ? sum + toMinor(i.product.price) * i.quantity : sum),
    0
  );
  const check = discountForSubtotal(coupon, subtotalMinor);
  if (!check.ok) return NextResponse.json({ error: check.reason }, { status: 409 });

  await prisma.cart.update({ where: { id: cart.id }, data: { couponId: coupon.id } });
  return NextResponse.json(summariseCart(await findCartById(cart.id)));
}

export async function DELETE(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ ok: true });
  const cartId = req.cookies.get(CART_COOKIE)?.value;
  if (!cartId) return NextResponse.json({ error: "No cart" }, { status: 404 });
  await prisma.cart.update({ where: { id: cartId }, data: { couponId: null } });
  return NextResponse.json(summariseCart(await findCartById(cartId)));
}
