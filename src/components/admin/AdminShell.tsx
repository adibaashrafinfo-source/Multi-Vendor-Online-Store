import type { ReactNode } from "react";
import PortalShell, { type PortalNavItem } from "@/components/portal/PortalShell";

/**
 * Admin panel nav — layout-spec.md section 8 lists seven entries. Prompt 6
 * builds Dashboard, Vendors and Payouts; the other three are shown as
 * upcoming rather than as links that 404.
 */
const NAV = [
  { key: "dashboard", label: "Dashboard", href: "/admin/dashboard" },
  { key: "vendors", label: "Vendors", href: "/admin/vendors" },
  { key: "products", label: "Products", href: "/admin/products", upcoming: true },
  { key: "orders", label: "Orders", href: "/admin/orders", upcoming: true },
  { key: "payouts", label: "Payouts", href: "/admin/payouts" },
  { key: "reports", label: "Reports", href: "/admin/reports", upcoming: true },
  { key: "settings", label: "Settings", href: "/admin/settings", upcoming: true },
] as const satisfies readonly PortalNavItem[];

export type AdminNavKey = (typeof NAV)[number]["key"];

export default function AdminShell({
  active,
  title,
  actions,
  children,
}: {
  active: AdminNavKey;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PortalShell eyebrow="Admin panel" heading="Your Marketplace" nav={NAV} active={active} title={title} actions={actions}>
      {children}
    </PortalShell>
  );
}
