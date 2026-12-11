import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";
import VendorRowActions from "@/components/admin/VendorRowActions";
import { Pager, SortHeader, humanStatus, readTableParams } from "@/components/vendor/table";

/**
 * Vendor approval queue — layout-spec.md section 8: a table with inline
 * Approve/Reject buttons and an editable commission % per row.
 *
 * Guarded by src/middleware.ts (role ADMIN); the PATCH behind the buttons
 * re-checks the role itself.
 */

export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/vendors";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "storeName", "status"] as const;
const FILTERS = [
  { key: "", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "SUSPENDED", label: "Suspended" },
  { key: "REJECTED", label: "Rejected" },
] as const;

type Status = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "asc" });

  const rawStatus = typeof searchParams.status === "string" ? searchParams.status : "";
  const status = (FILTERS.some((f) => f.key === rawStatus && f.key !== "") ? rawStatus : "") as Status | "";
  const where = status === "" ? {} : { status };

  const [total, vendors, counts] = await Promise.all([
    prisma.vendor.count({ where }),
    prisma.vendor.findMany({
      where,
      include: { user: { select: { name: true, email: true } }, _count: { select: { products: true } } },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.vendor.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countFor = (key: string) =>
    key === ""
      ? counts.reduce((sum, c) => sum + c._count._all, 0)
      : (counts.find((c) => c.status === key)?._count._all ?? 0);

  // Vendor.commissionPct null = use the platform default (CLAUDE.md).
  const defaultPct = process.env.DEFAULT_COMMISSION_PERCENT ?? "10";
  const params = status === "" ? undefined : { status };

  return (
    <AdminShell active="vendors" title="Vendors">
      <section className="portal-panel">
        <nav className="filter-tabs" aria-label="Filter by status">
          {FILTERS.map((filter) => {
            const isActive = filter.key === status;
            return (
              <Link
                key={filter.key || "all"}
                className={isActive ? "filter-tabs__tab is-active" : "filter-tabs__tab"}
                href={filter.key ? `${BASE_PATH}?status=${filter.key}` : BASE_PATH}
                aria-current={isActive ? "page" : undefined}
              >
                {filter.label}
                <span className="filter-tabs__count">{countFor(filter.key)}</span>
              </Link>
            );
          })}
        </nav>

        {total === 0 ? (
          <p className="portal-panel__empty">No vendors match this filter.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Store" column="storeName" basePath={BASE_PATH} sort={sort} dir={dir} params={params} />
                    <th scope="col" className="data-table__th">Owner</th>
                    <th scope="col" className="data-table__th">Phone</th>
                    <th scope="col" className="data-table__th is-numeric">Products</th>
                    <SortHeader label="Status" column="status" basePath={BASE_PATH} sort={sort} dir={dir} params={params} />
                    <SortHeader label="Applied" column="createdAt" numeric basePath={BASE_PATH} sort={sort} dir={dir} params={params} />
                    <th scope="col" className="data-table__th">Commission &amp; actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor) => (
                    <tr key={vendor.id}>
                      <td>
                        <span className="data-table__strong">{vendor.storeName}</span>
                        <span className="muted-block">{vendor.storeSlug}</span>
                      </td>
                      <td>
                        {vendor.user.name}
                        <span className="muted-block">{vendor.user.email}</span>
                      </td>
                      <td>{vendor.phone}</td>
                      <td className="is-numeric">{vendor._count.products}</td>
                      <td>
                        <span className={vendor.status === "APPROVED" ? "status-pill is-live" : "status-pill"}>
                          {humanStatus(vendor.status)}
                        </span>
                      </td>
                      <td className="is-numeric">{vendor.createdAt.toISOString().slice(0, 10)}</td>
                      <td>
                        <VendorRowActions
                          vendorId={vendor.id}
                          status={vendor.status as Status}
                          commissionPct={vendor.commissionPct === null ? null : Number(vendor.commissionPct)}
                          defaultPct={defaultPct}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              basePath={BASE_PATH}
              sort={sort}
              dir={dir}
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              params={params}
            />
          </>
        )}
      </section>
    </AdminShell>
  );
}
