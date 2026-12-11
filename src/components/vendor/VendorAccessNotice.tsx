import Link from "next/link";

/**
 * Shown when a signed-in user reaches the portal without an APPROVED Vendor
 * record. CLAUDE.md: vendor access is blocked until status === "APPROVED" —
 * this explains the state instead of leaking an empty dashboard.
 */
export default function VendorAccessNotice({
  reason,
}: {
  reason: "UNAUTHENTICATED" | "NOT_A_VENDOR" | "NOT_APPROVED";
}) {
  const copy = {
    UNAUTHENTICATED: {
      title: "Please sign in",
      body: "You need to be signed in to your vendor account to open the portal.",
      cta: { href: "/login?callbackUrl=%2Fvendor%2Fdashboard", label: "Sign in" },
    },
    NOT_A_VENDOR: {
      title: "No vendor store on this account",
      body: "This account does not have a store yet. Apply to sell and an admin will review your details.",
      cta: { href: "/vendor/apply", label: "Apply to sell" },
    },
    NOT_APPROVED: {
      title: "Your store is awaiting approval",
      body: "An admin is reviewing your application. You will be able to list products as soon as it is approved.",
      cta: { href: "/", label: "Back to shopping" },
    },
  }[reason];

  return (
    <main className="container portal-notice">
      <h1 className="portal-notice__title">{copy.title}</h1>
      <p className="portal-notice__body">{copy.body}</p>
      <Link className="btn btn--primary" href={copy.cta.href}>
        {copy.cta.label}
      </Link>
    </main>
  );
}
