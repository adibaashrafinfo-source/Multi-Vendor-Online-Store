import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import { formatTaka, toMinor } from "@/lib/money";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import { Pager, SortHeader, readTableParams } from "@/components/vendor/table";

/**
 * Vendor catalogue — layout-spec.md section 7: a table with sortable columns
 * and pagination, plus the "Add product" entry point. Scoped to this vendor's
 * own products by vendorId, never by a value from the query string.
 */

export const dynamic = "force-dynamic";

const BASE_PATH = "/vendor/products";
const PAGE_SIZE = 20;
const SORTABLE = ["title", "price", "stock", "createdAt"] as const;

export default async function VendorProducts({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });

  const [total, products] = await Promise.all([
    prisma.product.count({ where: { vendorId: vendor.id } }),
    prisma.product.findMany({
      where: { vendorId: vendor.id },
      include: {
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        _count: { select: { orderItems: true } },
      },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const header = { basePath: BASE_PATH, sort, dir };

  return (
    <VendorShell
      storeName={vendor.storeName}
      active="products"
      title="Products"
      actions={
        <Link className="btn btn--primary" href="/vendor/products/new">
          Add product
        </Link>
      }
    >
      <section className="portal-panel">
        {total === 0 ? (
          <p className="portal-panel__empty">
            You have no products yet. Use <strong>Add product</strong> to list your first one.
          </p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Product" column="title" {...header} />
                    <th scope="col" className="data-table__th">Category</th>
                    <SortHeader label="Price" column="price" numeric {...header} />
                    <SortHeader label="Stock" column="stock" numeric {...header} />
                    <th scope="col" className="data-table__th is-numeric">Orders</th>
                    <th scope="col" className="data-table__th">Listing</th>
                    <SortHeader label="Added" column="createdAt" numeric {...header} />
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          {product.images[0] ? (
                            <img className="product-cell__thumb" src={product.images[0].url} alt="" loading="lazy" />
                          ) : (
                            <span className="product-cell__thumb is-empty" aria-hidden="true" />
                          )}
                          <Link className="data-table__link" href={`/product/${product.slug}`}>
                            {product.title}
                          </Link>
                        </div>
                      </td>
                      <td>{product.category?.name ?? "Uncategorised"}</td>
                      <td className="is-numeric">{formatTaka(toMinor(product.price))}</td>
                      <td className="is-numeric">
                        {product.stock === 0 ? <span className="stock-out">Out of stock</span> : product.stock}
                      </td>
                      <td className="is-numeric">{product._count.orderItems}</td>
                      <td>
                        <span className={product.isActive ? "status-pill is-live" : "status-pill"}>
                          {product.isActive ? "Live" : "Hidden"}
                        </span>
                      </td>
                      <td className="is-numeric">{product.createdAt.toISOString().slice(0, 10)}</td>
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
