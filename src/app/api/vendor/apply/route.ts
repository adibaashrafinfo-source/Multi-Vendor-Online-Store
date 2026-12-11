import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";

const applySchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(6),
  storeName: z.string().min(2),
  nid: z.string().optional(),
});

// POST /api/vendor/apply
// Self-signup: creates User(role=VENDOR) + Vendor(status=PENDING).
// They cannot log in to /vendor until an admin approves from /admin/vendors.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const parsed = applySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { name, email, password, phone, storeName, nid } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Email already in use" }, { status: 409 });

  const base = storeName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "store";

  // Vendor.storeSlug is unique: two shops called "Dhaka Fashion" must not
  // collide into an unhandled P2002. Take the base name, else suffix it.
  let slug = base;
  if (await prisma.vendor.findUnique({ where: { storeSlug: slug }, select: { id: true } })) {
    slug = `${base}-${Math.random().toString(36).slice(2, 7)}`;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        role: "VENDOR",
        vendor: { create: { storeName, storeSlug: slug, phone, nid, status: "PENDING" } },
      },
      include: { vendor: true },
    });

    return NextResponse.json({ message: "Application received — pending admin approval", vendorId: user.vendor!.id });
  } catch (err) {
    // Two applications for the same email or store name can still land
    // between the checks above and this write.
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "That email or store name is already registered." }, { status: 409 });
    }
    throw err;
  }
}
