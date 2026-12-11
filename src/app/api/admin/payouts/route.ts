import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { fromMinor, toMinor } from "@/lib/money";

const createPayoutSchema = z.object({ vendorId: z.string().trim().min(1) });

// POST /api/admin/payouts  { vendorId }
// Batches every DELIVERED order's un-paid-out OrderItems for one vendor into
// a single Payout record. Admin marks it PAID once they've actually sent the
// money via bKash/Nagad/bank, with a reference number for the ledger.
export async function POST(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }

  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });

  const parsed = createPayoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "vendorId required" }, { status: 400 });
  const { vendorId } = parsed.data;

  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true } });
  if (!vendor) return NextResponse.json({ error: "No such vendor." }, { status: 404 });

  const payout = await prisma.$transaction(async (tx) => {
    // Read the items inside the transaction: two admins clicking "Create
    // payout" at once must not both batch the same OrderItems.
    const unpaidItems = await tx.orderItem.findMany({
      where: { vendorId, payoutId: null, order: { status: "DELIVERED" } },
      select: { id: true, vendorPayable: true },
    });
    if (unpaidItems.length === 0) return null;

    // Integer minor units while summing, per CLAUDE.md — no float math on money.
    const amountMinor = unpaidItems.reduce((sum, i) => sum + toMinor(i.vendorPayable), 0);

    const created = await tx.payout.create({
      data: { vendorId, amount: fromMinor(amountMinor).toFixed(2), status: "UNPAID" },
    });
    const claimed = await tx.orderItem.updateMany({
      where: { id: { in: unpaidItems.map((i) => i.id) }, payoutId: null },
      data: { payoutId: created.id },
    });
    if (claimed.count !== unpaidItems.length) {
      // Someone else batched part of this set between the read and the write.
      throw new Error("PAYOUT_RACE");
    }
    return { ...created, itemCount: unpaidItems.length };
  }).catch((err: unknown) => {
    if (err instanceof Error && err.message === "PAYOUT_RACE") return "RACE" as const;
    throw err;
  });

  if (payout === "RACE") {
    return NextResponse.json({ error: "Those items were just batched by someone else. Reload and try again." }, { status: 409 });
  }
  if (payout === null) {
    return NextResponse.json({ error: "Nothing to pay out for this vendor" }, { status: 400 });
  }

  return NextResponse.json({ payoutId: payout.id, amount: payout.amount, itemCount: payout.itemCount });
}

const markPaidSchema = z.object({
  payoutId: z.string().trim().min(1),
  // CLAUDE.md: the reference number IS the audit trail — not optional.
  reference: z.string().trim().min(3).max(191),
  method: z.enum(["bKash", "Nagad", "Bank transfer"]),
});

// PATCH /api/admin/payouts  { payoutId, reference, method }
// Admin confirms the money has actually gone out.
export async function PATCH(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }

  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });

  const parsed = markPaidSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { payoutId, reference, method } = parsed.data;

  // Only an UNPAID/PROCESSING batch can be marked paid: re-marking a PAID one
  // would overwrite the reference that proves the first payment.
  const updated = await prisma.payout.updateMany({
    where: { id: payoutId, status: { not: "PAID" } },
    data: { status: "PAID", reference, method, paidAt: new Date() },
  });

  if (updated.count === 0) {
    const exists = await prisma.payout.findUnique({ where: { id: payoutId }, select: { status: true } });
    if (!exists) return NextResponse.json({ error: "No such payout." }, { status: 404 });
    return NextResponse.json({ error: "That payout is already marked paid." }, { status: 409 });
  }

  const payout = await prisma.payout.findUnique({ where: { id: payoutId } });
  return NextResponse.json({ payout });
}
