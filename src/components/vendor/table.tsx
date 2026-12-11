import Link from "next/link";

/**
 * Sortable column header + pager for the vendor portal tables
 * (layout-spec.md section 7: "tables (sortable columns, pagination)").
 *
 * Sorting and paging are both URL state, so the tables stay Server
 * Components — no client-side store, and a sorted view is linkable.
 */

export type SortDir = "asc" | "desc";

/** Enum value -> readable label: "PENDING_PAYMENT" becomes "Pending payment". */
export function humanStatus(value: string) {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Reads ?sort= / ?dir= / ?page= with a whitelist, so the DB never sees a raw column name. */
export function readTableParams<T extends string>(
  searchParams: Record<string, string | string[] | undefined>,
  allowed: readonly T[],
  fallback: { sort: T; dir: SortDir },
) {
  const rawSort = typeof searchParams.sort === "string" ? searchParams.sort : "";
  const rawDir = typeof searchParams.dir === "string" ? searchParams.dir : "";
  const rawPage = typeof searchParams.page === "string" ? Number(searchParams.page) : 1;

  const sort = (allowed as readonly string[]).includes(rawSort) ? (rawSort as T) : fallback.sort;
  const dir: SortDir = rawDir === "asc" || rawDir === "desc" ? rawDir : fallback.dir;
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  return { sort, dir, page };
}

/** Keeps filters (e.g. ?status=PENDING) on sort and page links. */
function withParams(basePath: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function SortHeader({
  label,
  column,
  basePath,
  sort,
  dir,
  numeric,
  params,
}: {
  label: string;
  column: string;
  basePath: string;
  sort: string;
  dir: SortDir;
  numeric?: boolean;
  params?: Record<string, string>;
}) {
  const isActive = sort === column;
  // Clicking the active column flips direction; a new column starts descending
  // for numbers and dates (most useful first) and ascending for text.
  const nextDir: SortDir = isActive ? (dir === "asc" ? "desc" : "asc") : numeric ? "desc" : "asc";
  const ariaSort = isActive ? (dir === "asc" ? "ascending" : "descending") : "none";

  return (
    <th scope="col" aria-sort={ariaSort} className={numeric ? "data-table__th is-numeric" : "data-table__th"}>
      <Link className="data-table__sort" href={withParams(basePath, { ...params, sort: column, dir: nextDir })}>
        {label}
        <span aria-hidden="true" className="data-table__sort-arrow">
          {isActive ? (dir === "asc" ? "↑" : "↓") : "↕"}
        </span>
      </Link>
    </th>
  );
}

export function Pager({
  basePath,
  sort,
  dir,
  page,
  pageSize,
  total,
  params,
}: {
  basePath: string;
  sort: string;
  dir: SortDir;
  page: number;
  pageSize: number;
  total: number;
  params?: Record<string, string>;
}) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const link = (p: number) => withParams(basePath, { ...params, sort, dir, page: String(p) });

  return (
    <nav className="pager" aria-label="Pagination">
      <p className="pager__status">
        Showing {first}&ndash;{last} of {total}
      </p>
      <div className="pager__controls">
        {page > 1 ? (
          <Link className="pager__link" href={link(page - 1)} rel="prev">
            Previous
          </Link>
        ) : (
          <span className="pager__link is-disabled" aria-disabled="true">
            Previous
          </span>
        )}
        <span className="pager__page">
          Page {page} of {lastPage}
        </span>
        {page < lastPage ? (
          <Link className="pager__link" href={link(page + 1)} rel="next">
            Next
          </Link>
        ) : (
          <span className="pager__link is-disabled" aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
