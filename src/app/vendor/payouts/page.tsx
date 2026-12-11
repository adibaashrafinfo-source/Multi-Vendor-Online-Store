import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import { formatTaka, toMinor } from "@/lib/money";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import { Pager, SortHeader, humanStatus, readTableParams } from "@/components/vendor/table";

/**
 * Vendor payouts — CLAUDE.md: payouts are batched per vendor from delivered,
 * not-yet-paid-out OrderItems, and an admin marks them paid with a reference
 * number. This page is read-only; the vendor cannot create or release a batch.
 */

export const dynamic = "force-dynamic";

const BASE_PATH = "/vendor/payouts";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "amount", "status"] as const;

export default async function VendorPayouts({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });

  const [total, payouts, dueItems] = await Promise.all([
    prisma.payout.count({ where: { vendorId: vendor.id } }),
    prisma.payout.findMany({
      where: { vendorId: vendor.id },
      include: { _count: { select: { items: true } } },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.orderItem.findMany({
      where: { vendorId: vendor.id, payoutId: null, order: { status: "DELIVERED" } },
      select: { vendorPayable: true },
    }),
  ]);

  const dueMinor = dueItems.reduce((sum, i) => sum + toMinor(i.vendorPayable), 0);
  const header = { basePath: BASE_PATH, sort, dir };

  return (
    <VendorShell storeName={vendor.storeName} active="payouts" title="Payouts">
      <section className="portal-panel">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title">Awaiting next batch</h2>
        </div>
        <p className="payout-due">{formatTaka(dueMinor)}</p>
        <p className="portal-panel__note">
          {dueItems.length === 0
            ? "Nothing is waiting. Amounts move here once an order is marked delivered."
            : `From ${dueItems.length} delivered item${dueItems.length === 1 ? "" : "s"} not yet in a payout batch. An admin releases batches and records the transaction reference.`}
        </p>
      </section>

      <section className="portal-panel">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title">Payout history</h2>
        </div>

        {total === 0 ? (
          <p className="portal-panel__empty">No payouts have been issued yet.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Created" column="createdAt" numeric {...header} />
                    <SortHeader label="Amount" column="amount" numeric {...header} />
                    <th scope="col" className="data-table__th is-numeric">Items</th>
                    <th scope="col" className="data-table__th">Method</th>
                    <SortHeader label="Status" column="status" {...header} />
                    <th scope="col" className="data-table__th">Reference</th>
                    <th scope="col" className="data-table__th is-numeric">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout) => (
                    <tr key={payout.id}>
                      <td className="is-numeric">{payout.createdAt.toISOString().slice(0, 10)}</td>
                      <td className="is-numeric">{formatTaka(toMinor(payout.amount))}</td>
                      <td className="is-numeric">{payout._count.items}</td>
                      <td>{payout.method ?? "—"}</td>
                      <td>
                        <span className={payout.status === "PAID" ? "status-pill is-live" : "status-pill"}>
                          {humanStatus(payout.status)}
                        </span>
                      </td>
                      <td>{payout.reference ? <code className="order-ref">{payout.reference}</code> : "—"}</td>
                      <td className="is-numeric">{payout.paidAt ? payout.paidAt.toISOString().slice(0, 10) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} />
          </>
        )}
      </section>
    </VendorShell>
  );
}
