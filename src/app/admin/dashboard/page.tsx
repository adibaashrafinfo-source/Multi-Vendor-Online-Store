import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatTaka, toMinor } from "@/lib/money";
import AdminShell from "@/components/admin/AdminShell";
import MetricCard from "@/components/vendor/MetricCard";
import SalesChart, { type SalesPoint } from "@/components/admin/SalesChart";
import { humanStatus } from "@/components/vendor/table";

/**
 * Admin dashboard — layout-spec.md section 8: platform-wide metric cards
 * (GMV, orders today, active vendors, pending payouts) plus a simple
 * sales-over-time chart.
 *
 * Pages under /admin are guarded by src/middleware.ts (role ADMIN).
 */

export const dynamic = "force-dynamic";

const CHART_DAYS = 14;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export default async function AdminDashboard() {
  const today = startOfToday();
  const chartStart = new Date(today);
  chartStart.setDate(chartStart.getDate() - (CHART_DAYS - 1));

  const [gmvOrders, ordersToday, activeVendors, pendingPayouts, unbatchedItems, recentVendors, pendingVendors, chartOrders] =
    await Promise.all([
      // GMV: everything sold through the platform, cancellations excluded.
      prisma.order.findMany({ where: { status: { not: "CANCELLED" } }, select: { total: true } }),
      prisma.order.count({ where: { createdAt: { gte: today }, status: { not: "CANCELLED" } } }),
      prisma.vendor.count({ where: { status: "APPROVED" } }),
      prisma.payout.findMany({ where: { status: { not: "PAID" } }, select: { amount: true } }),
      // Money owed that has not been put in a batch yet.
      prisma.orderItem.findMany({
        where: { payoutId: null, order: { status: "DELIVERED" } },
        select: { vendorPayable: true },
      }),
      prisma.vendor.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { email: true } } },
      }),
      prisma.vendor.count({ where: { status: "PENDING" } }),
      prisma.order.findMany({
        where: { createdAt: { gte: chartStart }, status: { not: "CANCELLED" } },
        select: { createdAt: true, total: true },
      }),
    ]);

  const gmvMinor = gmvOrders.reduce((sum, o) => sum + toMinor(o.total), 0);
  const pendingPayoutMinor = pendingPayouts.reduce((sum, p) => sum + toMinor(p.amount), 0);
  const unbatchedMinor = unbatchedItems.reduce((sum, i) => sum + toMinor(i.vendorPayable), 0);

  const buckets = new Map<string, number>();
  for (const order of chartOrders) {
    const key = dayKey(order.createdAt);
    buckets.set(key, (buckets.get(key) ?? 0) + toMinor(order.total));
  }
  const points: SalesPoint[] = Array.from({ length: CHART_DAYS }, (_, i) => {
    const date = new Date(chartStart);
    date.setDate(chartStart.getDate() + i);
    return { date, totalMinor: buckets.get(dayKey(date)) ?? 0 };
  });

  return (
    <AdminShell
      active="dashboard"
      title="Dashboard"
      actions={
        pendingVendors > 0 ? (
          <Link className="btn btn--primary" href="/admin/vendors?status=PENDING">
            {pendingVendors} vendor{pendingVendors === 1 ? "" : "s"} to review
          </Link>
        ) : undefined
      }
    >
      <section className="metric-grid" aria-label="Platform metrics">
        <MetricCard label="GMV" value={formatTaka(gmvMinor)} hint="All orders placed, cancellations excluded" tone="brand" />
        <MetricCard label="Orders today" value={String(ordersToday)} hint="Placed since midnight" />
        <MetricCard
          label="Active vendors"
          value={String(activeVendors)}
          hint={pendingVendors > 0 ? `${pendingVendors} awaiting approval` : "No applications waiting"}
        />
        <MetricCard
          label="Pending payouts"
          value={formatTaka(pendingPayoutMinor)}
          hint={
            unbatchedMinor > 0
              ? `Batched but unpaid. A further ${formatTaka(unbatchedMinor)} is delivered and not yet batched.`
              : "Batched but not yet paid"
          }
        />
      </section>

      <section className="portal-panel" aria-labelledby="sales-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="sales-heading">
            Sales, last {CHART_DAYS} days
          </h2>
        </div>
        <SalesChart points={points} />
      </section>

      <section className="portal-panel" aria-labelledby="newest-vendors-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="newest-vendors-heading">
            Newest vendors
          </h2>
          <Link className="btn btn--text" href="/admin/vendors">
            All vendors
          </Link>
        </div>
        {recentVendors.length === 0 ? (
          <p className="portal-panel__empty">No vendors have applied yet.</p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Store</th>
                  <th scope="col" className="data-table__th">Owner</th>
                  <th scope="col" className="data-table__th">Status</th>
                  <th scope="col" className="data-table__th is-numeric">Applied</th>
                </tr>
              </thead>
              <tbody>
                {recentVendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td>{vendor.storeName}</td>
                    <td>{vendor.user.email}</td>
                    <td>
                      <span className={vendor.status === "APPROVED" ? "status-pill is-live" : "status-pill"}>
                        {humanStatus(vendor.status)}
                      </span>
                    </td>
                    <td className="is-numeric">{vendor.createdAt.toISOString().slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminShell>
  );
}
