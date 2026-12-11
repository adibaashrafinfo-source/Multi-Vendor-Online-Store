import type { ReactNode } from "react";
import PortalShell, { type PortalNavItem } from "@/components/portal/PortalShell";

/** Vendor portal nav — layout-spec.md section 7. */
const NAV = [
  { key: "overview", label: "Overview", href: "/vendor/dashboard" },
  { key: "products", label: "Products", href: "/vendor/products" },
  { key: "orders", label: "Orders", href: "/vendor/orders" },
  { key: "payouts", label: "Payouts", href: "/vendor/payouts" },
  { key: "settings", label: "Store Settings", href: "/vendor/settings" },
] as const satisfies readonly PortalNavItem[];

export type VendorNavKey = (typeof NAV)[number]["key"];

export default function VendorShell({
  storeName,
  active,
  title,
  actions,
  children,
}: {
  storeName: string;
  active: VendorNavKey;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PortalShell eyebrow="Vendor portal" heading={storeName} nav={NAV} active={active} title={title} actions={actions}>
      {children}
    </PortalShell>
  );
}
