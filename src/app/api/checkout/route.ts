import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { CART_COOKIE, discountForSubtotal, findCartById } from "@/lib/cart";
import { fromMinor, toMinor } from "@/lib/money";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";

// Input shape adapted for Prompt 4: the buyer comes from the next-auth
// session (never the request body — that was spoofable) and the line items
// come from the cookie-backed Cart instead of a raw items array.
// The commission-splitting block below is unchanged.
const checkoutSchema = z.object({
  paymentMethod: z.enum(["BKASH", "NAGAD", "COD"]),
  shippingName: z.string().min(2),
  shippingPhone: z.string().min(6),
  shippingAddress: z.string().min(5),
});

const DEFAULT_COMMISSION = Number(process.env.DEFAULT_COMMISSION_PERCENT || 10);

// POST /api/checkout
// Core logic: ONE cart -> ONE order, but line items keep their own vendorId
// so each vendor only ever sees their own OrderItems, and each line item
// carries its own commission snapshot for payout accounting later.
export async function POST(req: NextRequest) {
  // Preview mode (no DATABASE_URL): nothing to write an order into.
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });

  const session = await getServerSession(authOptions);
  const customerId = (session?.user as { id?: string } | undefined)?.id;
  if (!customerId) {
    return NextResponse.json({ error: "You need to be signed in to place an order" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { paymentMethod, shippingName, shippingPhone, shippingAddress } = parsed.data;

  const cartId = req.cookies.get(CART_COOKIE)?.value;
  const cart = cartId ? await findCartById(cartId) : null;
  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  // Cart rows -> the same { productId, quantity } shape the original route took.
  const items = cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity }));

  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    include: { vendor: true },
  });

  if (products.length !== productIds.length) {
    return NextResponse.json({ error: "One or more products are no longer available" }, { status: 409 });
  }

  // stock check before touching the DB in a transaction
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId)!;
    if (product.stock < item.quantity) {
      return NextResponse.json({ error: `"${product.title}" only has ${product.stock} left` }, { status: 409 });
    }
  }

  let subtotal = 0;
  const lineItems = items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!;
    const unitPrice = Number(product.price);
    const lineTotal = unitPrice * item.quantity;
    const commissionPct = product.vendor.commissionPct
      ? Number(product.vendor.commissionPct)
      : DEFAULT_COMMISSION;
    const commissionAmt = Number((lineTotal * (commissionPct / 100)).toFixed(2));
    subtotal += lineTotal;
    return {
      productId: product.id,
      vendorId: product.vendorId,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      commissionPct,
      commissionAmt,
      vendorPayable: Number((lineTotal - commissionAmt).toFixed(2)),
    };
  });

  const deliveryFee = 0; // TODO: plug in Steadfast/Pathao rate card by district

  // Coupon: platform-funded. It reduces the order total only — note that the
  // lineItems above are already built, so every vendorPayable and commission
  // snapshot is computed on the undiscounted lineTotal and stays untouched.
  const subtotalMinor = toMinor(subtotal);
  let discountMinor = 0;
  if (cart.coupon) {
    const check = discountForSubtotal(cart.coupon, subtotalMinor);
    if (!check.ok) {
      return NextResponse.json({ error: check.reason, field: "coupon" }, { status: 409 });
    }
    discountMinor = check.discountMinor;
  }
  const discount = fromMinor(discountMinor);
  const total = fromMinor(subtotalMinor - discountMinor + toMinor(deliveryFee));

  const couponId = cart.coupon?.id ?? null;
  const couponCode = cart.coupon?.code ?? null;
  const couponLimit = cart.coupon?.usageLimit ?? null;

  const order = await prisma.$transaction(async (tx) => {
    // Claim one redemption atomically: the UPDATE only matches while the
    // coupon is still under its limit, so two simultaneous checkouts cannot
    // both take the last use.
    if (couponId && couponLimit !== null) {
      const claimed = await tx.coupon.updateMany({
        where: { id: couponId, usedCount: { lt: couponLimit } },
        data: { usedCount: { increment: 1 } },
      });
      if (claimed.count === 0) {
        throw new Error("COUPON_EXHAUSTED");
      }
    } else if (couponId) {
      await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
    }

    const created = await tx.order.create({
      data: {
        customerId,
        paymentMethod,
        paymentStatus: paymentMethod === "COD" ? "PENDING_VERIFICATION" : "PENDING_VERIFICATION",
        shippingName,
        shippingPhone,
        shippingAddress,
        subtotal,
        deliveryFee,
        discount,
        couponId,
        couponCode,
        total,
        items: { create: lineItems },
      },
      include: { items: true },
    });

    // decrement stock per product
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // The cart has become this order — empty it so a refresh cannot re-submit.
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { couponId: null } });

    return created;
  }).catch((e: unknown) => {
    if (e instanceof Error && e.message === "COUPON_EXHAUSTED") return null;
    throw e;
  });

  if (!order) {
    return NextResponse.json(
      { error: "That coupon was just fully redeemed. Remove it to continue.", field: "coupon" },
      { status: 409 }
    );
  }

  // TODO: if paymentMethod is BKASH/NAGAD, kick off the merchant API flow here
  // and only flip paymentStatus to VERIFIED once their callback confirms it.
  // Until merchant API approval lands, admin verifies manually from /admin/orders.

  return NextResponse.json({ orderId: order.id, total: order.total });
}
