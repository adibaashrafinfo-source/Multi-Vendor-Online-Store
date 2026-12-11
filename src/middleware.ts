import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { isDemoMode, DEMO_AUTH_SECRET } from "@/lib/demo";

// Route guard: /vendor/* needs role VENDOR, /admin/* needs role ADMIN.
// Wrong role -> bounced to home instead of 403ing silently.
export default withAuth(
  function middleware(req) {
    const role = (req.nextauth.token as any)?.role;
    const path = req.nextUrl.pathname;

    if (path.startsWith("/vendor") && role !== "VENDOR") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (path.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: { authorized: ({ token }) => !!token },
    // Same fallback as authOptions: preview mode has no accounts to sign in to.
    secret: process.env.NEXTAUTH_SECRET ?? (isDemoMode ? DEMO_AUTH_SECRET : undefined),
  }
);

export const config = {
  // /vendor/apply is the public self-signup page — it must stay reachable by
  // logged-out visitors and by customers, otherwise nobody can ever become a
  // vendor (the header "Sell on our platform" and footer "Become a Vendor"
  // links both point at it). Everything else under /vendor stays guarded.
  matcher: ["/vendor/((?!apply).*)", "/admin/:path*"],
};
