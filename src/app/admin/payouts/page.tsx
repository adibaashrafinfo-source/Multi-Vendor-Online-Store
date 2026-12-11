import { prisma } from "@/lib/prisma";
import { formatTaka, toMinor } from "@/lib/money";
import AdminShell from "@/components/admin/AdminShell";
import { CreatePayoutButton, MarkPaidForm } from "@/components/admin/PayoutActions";
import { Pager, SortHeader, humanStatus, readTableParams } from "@/components/vendor/table";

/**
 * Admin payouts — CLAUDE.md: batched per vendor from delivered,
 * not-yet-paid-out OrderItems, then marked paid with a reference number.
 *
 * The top table is what is owed but not yet batched; the lower one is the
 * ledger of batches, newest first.
 */

export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/payouts";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "amount", "status"] as const;

export default async function AdminPayoutsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });

  // Owed-but-unbatched, grouped per vendor. _sum runs in the database, so the
  // Decimal never passes through a float on the way here.
  const [outstanding, total, payouts] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["vendorId"],
      where: { payoutId: null, order: { status: "DELIVERED" } },
      _sum: { vendorPayable: true },
      _count: { _all: true },
    }),
    prisma.payout.count(),
    prisma.payout.findMany({
      include: { vendor: { select: { storeName: true } }, _count: { select: { items: true } } },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const vendors = outstanding.length
    ? await prisma.vendor.findMany({
        where: { id: { in: outstanding.map((o) => o.vendorId) } },
        select: { id: true, storeName: true, status: true },
      })
    : [];
  const vendorById = new Map(vendors.map((v) => [v.id, v]));

  const rows = outstanding
    .map((group) => ({
      vendorId: group.vendorId,
      vendor: vendorById.get(group.vendorId),
      itemCount: group._count._all,
      amountMinor: toMinor(group._sum.vendorPayable ?? 0),
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);

  const owedMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);

  return (
    <AdminShell active="payouts" title="Payouts">
      <section className="portal-panel" aria-labelledby="owed-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="owed-heading">
            Outstanding, not yet batched
          </h2>
          <p className="portal-panel__total">{formatTaka(owedMinor)}</p>
        </div>

        {rows.length === 0 ? (
          <p className="portal-panel__empty">
            Nothing is owed right now. Amounts appear here once an order is marked delivered.
          </p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Vendor</th>
                  <th scope="col" className="data-table__th">Store status</th>
                  <th scope="col" className="data-table__th is-numeric">Items</th>
                  <th scope="col" className="data-table__th is-numeric">Owed</th>
                  <th scope="col" className="data-table__th">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.vendorId}>
                    <td>
                      <span className="data-table__strong">{row.vendor?.storeName ?? "Unknown vendor"}</span>
                    </td>
                    <td>
                      <span className={row.vendor?.status === "APPROVED" ? "status-pill is-live" : "status-pill"}>
                        {humanStatus(row.vendor?.status ?? "UNKNOWN")}
                      </span>
                    </td>
                    <td className="is-numeric">{row.itemCount}</td>
                    <td className="is-numeric">{formatTaka(row.amountMinor)}</td>
                    <td>
                      <CreatePayoutButton vendorId={row.vendorId} amountLabel={formatTaka(row.amountMinor)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="portal-panel" aria-labelledby="ledger-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="ledger-heading">
            Payout ledger
          </h2>
        </div>

        {total === 0 ? (
          <p className="portal-panel__empty">No payout batches have been created yet.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Created" column="createdAt" numeric basePath={BASE_PATH} sort={sort} dir={dir} />
                    <th scope="col" className="data-table__th">Vendor</th>
                    <SortHeader label="Amount" column="amount" numeric basePath={BASE_PATH} sort={sort} dir={dir} />
                    <th scope="col" className="data-table__th is-numeric">Items</th>
                    <SortHeader label="Status" column="status" basePath={BASE_PATH} sort={sort} dir={dir} />
                    <th scope="col" className="data-table__th">Reference</th>
                    <th scope="col" className="data-table__th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout) => (
                    <tr key={payout.id}>
                      <td className="is-numeric">{payout.createdAt.toISOString().slice(0, 10)}</td>
                      <td>{payout.vendor.storeName}</td>
                      <td className="is-numeric">{formatTaka(toMinor(payout.amount))}</td>
                      <td className="is-numeric">{payout._count.items}</td>
                      <td>
                        <span className={payout.status === "PAID" ? "status-pill is-live" : "status-pill"}>
                          {humanStatus(payout.status)}
                        </span>
                      </td>
                      <td>
                        {payout.reference ? (
                          <>
                            <code className="order-ref">{payout.reference}</code>
                            <span className="muted-block">
                              {payout.method ?? "—"}
                              {payout.paidAt ? ` · ${payout.paidAt.toISOString().slice(0, 10)}` : ""}
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {payout.status === "PAID" ? (
                          <span className="muted-inline">Settled</span>
                        ) : (
                          <MarkPaidForm payoutId={payout.id} />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} />
          </>
        )}
      </section>
    </AdminShell>
  );
}
