import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { adminDenied, requireAdmin } from "@/lib/admin";

// GET /api/admin/vendors?status=PENDING -> the approval queue
export async function GET(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }

  const raw = new URL(req.url).searchParams.get("status");
  const parsedStatus = z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).safeParse(raw);
  if (raw !== null && !parsedStatus.success) {
    return NextResponse.json({ error: "Unknown status filter." }, { status: 400 });
  }

  const vendors = await prisma.vendor.findMany({
    where: parsedStatus.success ? { status: parsedStatus.data } : undefined,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ vendors });
}

const patchVendorSchema = z
  .object({
    vendorId: z.string().trim().min(1),
    status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
    // null clears the override, so the platform default applies again.
    commissionPct: z.number().min(0).max(100).nullable().optional(),
  })
  .refine((v) => v.status !== undefined || v.commissionPct !== undefined, {
    message: "Send a status, a commission, or both.",
  });

// PATCH /api/admin/vendors  { vendorId, status?, commissionPct? }
export async function PATCH(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }

  const body = await req.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });

  const parsed = patchVendorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { vendorId, status, commissionPct } = parsed.data;

  const existing = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { approvedAt: true } });
  if (!existing) return NextResponse.json({ error: "No such vendor." }, { status: 404 });

  const vendor = await prisma.vendor.update({
    where: { id: vendorId },
    data: {
      status,
      // Decimal column: a fixed 2-decimal string, never a float.
      commissionPct: commissionPct === undefined ? undefined : commissionPct === null ? null : commissionPct.toFixed(2),
      // Stamp the first approval only; re-approving a suspended store keeps
      // the original date, which is what the audit trail should show.
      approvedAt: status === "APPROVED" && existing.approvedAt === null ? new Date() : undefined,
    },
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json({ vendor });
}
