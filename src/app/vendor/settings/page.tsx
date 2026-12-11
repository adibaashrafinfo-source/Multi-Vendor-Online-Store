import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import { humanStatus } from "@/components/vendor/table";

/**
 * Store Settings — the fifth nav item in layout-spec.md section 7.
 *
 * Read-only for now: there is no PATCH route for Vendor yet, and store name /
 * slug / commission are things an admin signs off on, not something a vendor
 * edits silently (storeSlug is in every product URL; commissionPct is the
 * commercial agreement). TODO: add PATCH /api/vendor for the fields a vendor
 * may change on their own (phone, display name), leaving slug and commission
 * to the admin panel in Prompt 6.
 */

export const dynamic = "force-dynamic";

export default async function VendorSettings() {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const user = await prisma.user.findUnique({
    where: { id: vendor.userId },
    select: { name: true, email: true },
  });

  // Vendor.commissionPct null means "use the platform default" (CLAUDE.md).
  const defaultPct = process.env.DEFAULT_COMMISSION_PERCENT ?? "10";
  const effectivePct = vendor.commissionPct === null ? defaultPct : String(Number(vendor.commissionPct));

  const rows: { label: string; value: string; note?: string }[] = [
    { label: "Store name", value: vendor.storeName },
    { label: "Store slug", value: vendor.storeSlug, note: "Used wherever your store is linked — an admin can change it." },
    { label: "Status", value: humanStatus(vendor.status) },
    {
      label: "Commission",
      value: `${effectivePct}%`,
      note:
        vendor.commissionPct === null
          ? "Platform default. The rate in force at sale time is stored on each order line and never changes afterwards."
          : "Agreed rate for your store. The rate in force at sale time is stored on each order line and never changes afterwards.",
    },
    { label: "Contact phone", value: vendor.phone },
    { label: "Account name", value: user?.name ?? "—" },
    { label: "Account email", value: user?.email ?? "—" },
    { label: "NID / trade licence", value: vendor.nid ?? "Not provided" },
    { label: "Applied", value: vendor.createdAt.toISOString().slice(0, 10) },
    { label: "Approved", value: vendor.approvedAt ? vendor.approvedAt.toISOString().slice(0, 10) : "—" },
  ];

  return (
    <VendorShell storeName={vendor.storeName} active="settings" title="Store Settings">
      <section className="portal-panel">
        <dl className="settings-list">
          {rows.map((row) => (
            <div className="settings-list__row" key={row.label}>
              <dt className="settings-list__label">{row.label}</dt>
              <dd className="settings-list__value">
                {row.value}
                {row.note ? <span className="settings-list__note">{row.note}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        <p className="portal-panel__note">
          These details are read-only here. To change your store name, URL or commission, contact an admin &mdash; they are
          part of your approved listing.
        </p>
      </section>
    </VendorShell>
  );
}
