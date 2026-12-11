import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Resolves the Vendor record for the signed-in user.
 *
 * Routes under /vendor are already role-gated by src/middleware.ts, but API
 * handlers are not — so anything that writes on a vendor's behalf must call
 * this and check the result rather than trusting a vendorId from the client.
 *
 * CLAUDE.md: vendors are blocked until Vendor.status === "APPROVED".
 */
export async function getSessionVendor() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return { vendor: null as null, reason: "UNAUTHENTICATED" as const };

  const vendor = await prisma.vendor.findUnique({ where: { userId } });
  if (!vendor) return { vendor: null as null, reason: "NOT_A_VENDOR" as const };
  if (vendor.status !== "APPROVED") return { vendor: null as null, reason: "NOT_APPROVED" as const };

  return { vendor, reason: null };
}
