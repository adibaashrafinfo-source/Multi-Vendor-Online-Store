import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import { formatTaka, toMinor } from "@/lib/money";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import MetricCard from "@/components/vendor/MetricCard";
import { humanStatus } from "@/components/vendor/table";

/**
 * Vendor Overview — layout-spec.md section 7.
 *
 * Metric cards on top, then a short read-only recent-orders table. No forms
 * here on purpose: the spec says "never dense forms on the overview page
 * itself" — adding/editing products lives under /vendor/products.
 *
 * Protected by src/middleware.ts (role VENDOR); getSessionVendor() re-checks
 * that the Vendor record exists and is APPROVED.
 */

export const dynamic = "force-dynamic";

// Orders the vendor still has work to do on. SHIPPED is excluded: it has left
// the vendor's hands. DELIVERED/CANCELLED are finished either way.
const PENDING_STATUSES = ["PENDING_PAYMENT", "PAID", "PROCESSING"] as const;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export default async function VendorOverview() {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const [salesToday, pendingOrderGroups, payoutDue, ratings, productCount, recentItems] = await Promise.all([
    // Sales today = this vendor's own line totals on orders placed today,
    // cancelled orders excluded.
    prisma.orderItem.findMany({
      where: {
        vendorId: vendor.id,
        order: { createdAt: { gte: startOfToday() }, status: { not: "CANCELLED" } },
      },
      select: { lineTotal: true },
    }),
    // Distinct orders, not line items — one order with three of this vendor's
    // products is one order to pack.
    prisma.orderItem.groupBy({
      by: ["orderId"],
      where: { vendorId: vendor.id, order: { status: { in: [...PENDING_STATUSES] } } },
    }),
    // CLAUDE.md: payouts are batched from delivered, not-yet-paid-out items.
    prisma.orderItem.findMany({
      where: { vendorId: vendor.id, payoutId: null, order: { status: "DELIVERED" } },
      select: { vendorPayable: true },
    }),
    prisma.review.aggregate({
      where: { product: { vendorId: vendor.id } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.product.count({ where: { vendorId: vendor.id } }),
    prisma.orderItem.findMany({
      where: { vendorId: vendor.id },
      include: { product: { select: { title: true, slug: true } }, order: { select: { status: true, createdAt: true } } },
      take: 8,
      orderBy: { order: { createdAt: "desc" } },
    }),
  ]);

  // Money stays in integer minor units between the DB read and the display.
  const salesTodayMinor = salesToday.reduce((sum, i) => sum + toMinor(i.lineTotal), 0);
  const payoutDueMinor = payoutDue.reduce((sum, i) => sum + toMinor(i.vendorPayable), 0);
  const avgRating = ratings._avg.rating;
  const reviewCount = ratings._count.rating;

  return (
    <VendorShell storeName={vendor.storeName} active="overview" title="Overview">
      <section className="metric-grid" aria-label="Store metrics">
        <MetricCard
          label="Sales today"
          value={formatTaka(salesTodayMinor)}
          hint={salesTodayMinor > 0 ? "Your line totals on orders placed today" : "No orders placed today yet"}
          tone="brand"
        />
        <MetricCard
          label="Pending orders"
          value={String(pendingOrderGroups.length)}
          hint="Paid or processing, not yet shipped"
        />
        <MetricCard
          label="Payout due"
          value={formatTaka(payoutDueMinor)}
          hint="Delivered items not yet in a payout batch"
        />
        <MetricCard
          label="Store rating"
          value={avgRating === null ? "—" : `${avgRating.toFixed(1)} / 5`}
          hint={
            reviewCount === 0
              ? "No reviews yet"
              : `Average of ${reviewCount} review${reviewCount === 1 ? "" : "s"} across your products`
          }
        />
      </section>

      <section className="portal-panel" aria-labelledby="recent-orders-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="recent-orders-heading">
            Recent orders
          </h2>
          <Link className="btn btn--text" href="/vendor/orders">
            All orders
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <p className="portal-panel__empty">
            No orders yet. {productCount === 0 ? "Add your first product to start selling." : "Orders will appear here as they come in."}
          </p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th is-numeric">Qty</th>
                  <th scope="col" className="data-table__th is-numeric">Line total</th>
                  <th scope="col" className="data-table__th is-numeric">Your payable</th>
                  <th scope="col" className="data-table__th">Order status</th>
                  <th scope="col" className="data-table__th">Payout</th>
                </tr>
              </thead>
              <tbody>
                {recentItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link className="data-table__link" href={`/product/${item.product.slug}`}>
                        {item.product.title}
                      </Link>
                    </td>
                    <td className="is-numeric">{item.quantity}</td>
                    <td className="is-numeric">{formatTaka(toMinor(item.lineTotal))}</td>
                    <td className="is-numeric">{formatTaka(toMinor(item.vendorPayable))}</td>
                    <td>
                      <span className="status-pill">{humanStatus(item.order.status)}</span>
                    </td>
                    <td>{item.payoutId ? "Paid out" : "Pending"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </VendorShell>
  );
}
