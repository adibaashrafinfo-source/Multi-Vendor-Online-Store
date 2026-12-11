import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Admin check for API routes.
 *
 * src/middleware.ts guards the /admin *pages*, but its matcher does not cover
 * /api/admin/* — so without this, the admin endpoints are callable by anyone
 * with curl. Every handler under /api/admin must start with this.
 */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;

  if (!user?.id) return { admin: null as null, reason: "UNAUTHENTICATED" as const };
  if (user.role !== "ADMIN") return { admin: null as null, reason: "NOT_ADMIN" as const };

  return { admin: { id: user.id }, reason: null };
}

/** The 401/403 response for a failed requireAdmin(), so every route answers alike. */
export function adminDenied(reason: "UNAUTHENTICATED" | "NOT_ADMIN") {
  return reason === "UNAUTHENTICATED"
    ? { error: "Sign in as an administrator.", status: 401 as const }
    : { error: "This account is not an administrator.", status: 403 as const };
}
