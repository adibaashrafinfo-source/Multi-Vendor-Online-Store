import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import { formatTaka, toMinor } from "@/lib/money";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import { Pager, SortHeader, humanStatus, readTableParams } from "@/components/vendor/table";

/**
 * Vendor orders — one row per order line, because an Order can hold several
 * vendors' items and this vendor may only ever see its own (CLAUDE.md: one
 * cart -> one Order, OrderItems carry vendorId).
 */

export const dynamic = "force-dynamic";

const BASE_PATH = "/vendor/orders";
const PAGE_SIZE = 20;
const SORTABLE = ["placedAt", "quantity", "lineTotal", "vendorPayable"] as const;

const ORDER_BY: Record<(typeof SORTABLE)[number], (dir: "asc" | "desc") => Prisma.OrderItemOrderByWithRelationInput> = {
  placedAt: (dir) => ({ order: { createdAt: dir } }),
  quantity: (dir) => ({ quantity: dir }),
  lineTotal: (dir) => ({ lineTotal: dir }),
  vendorPayable: (dir) => ({ vendorPayable: dir }),
};

export default async function VendorOrders({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "placedAt", dir: "desc" });

  const [total, items] = await Promise.all([
    prisma.orderItem.count({ where: { vendorId: vendor.id } }),
    prisma.orderItem.findMany({
      where: { vendorId: vendor.id },
      include: {
        product: { select: { title: true, slug: true } },
        order: { select: { id: true, status: true, paymentMethod: true, paymentStatus: true, createdAt: true } },
      },
      orderBy: ORDER_BY[sort](dir),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const header = { basePath: BASE_PATH, sort, dir };

  return (
    <VendorShell storeName={vendor.storeName} active="orders" title="Orders">
      <section className="portal-panel">
        {total === 0 ? (
          <p className="portal-panel__empty">No orders yet. Your sales will show up here line by line.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Placed" column="placedAt" numeric {...header} />
                    <th scope="col" className="data-table__th">Order</th>
                    <th scope="col" className="data-table__th">Product</th>
                    <SortHeader label="Qty" column="quantity" numeric {...header} />
                    <SortHeader label="Line total" column="lineTotal" numeric {...header} />
                    <th scope="col" className="data-table__th is-numeric">Commission</th>
                    <SortHeader label="Your payable" column="vendorPayable" numeric {...header} />
                    <th scope="col" className="data-table__th">Status</th>
                    <th scope="col" className="data-table__th">Payment</th>
                    <th scope="col" className="data-table__th">Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="is-numeric">{item.order.createdAt.toISOString().slice(0, 10)}</td>
                      <td>
                        <code className="order-ref">{item.order.id.slice(-8)}</code>
                      </td>
                      <td>
                        <Link className="data-table__link" href={`/product/${item.product.slug}`}>
                          {item.product.title}
                        </Link>
                      </td>
                      <td className="is-numeric">{item.quantity}</td>
                      <td className="is-numeric">{formatTaka(toMinor(item.lineTotal))}</td>
                      <td className="is-numeric">
                        {formatTaka(toMinor(item.commissionAmt))}
                        <span className="muted-inline"> ({Number(item.commissionPct)}%)</span>
                      </td>
                      <td className="is-numeric">{formatTaka(toMinor(item.vendorPayable))}</td>
                      <td>
                        <span className="status-pill">{humanStatus(item.order.status)}</span>
                      </td>
                      <td>
                        {item.order.paymentMethod}
                        <span className="muted-inline"> / {humanStatus(item.order.paymentStatus)}</span>
                      </td>
                      <td>{item.payoutId ? "Paid out" : "Pending"}</td>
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
