"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AppTable,
  Card,
  DataToolbar,
  EmptyState,
  ErrorBlock,
  PageHeader,
  PaginationBar,
  SkeletonRows,
  StatTile,
  type AppTableColumn,
} from "@/components/ui";

export type ListStat = { label: string; value: ReactNode; hint?: string; icon?: ReactNode };

/**
 * Client-side search, filter and paging for list pages (spec §9: ~10 per page).
 * `searchText` returns the text a row is searched by.
 */
export function useListState<T>(
  rows: T[] | undefined,
  { searchText, filter, pageSize = 10 }: { searchText: (row: T) => string; filter?: (row: T) => boolean; pageSize?: number },
) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter((row) => (!filter || filter(row)) && (!q || searchText(row).toLowerCase().includes(q)));
  }, [rows, search, filter, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  // Back to page 1 when the result set changes size underneath us.
  useEffect(() => setPage(1), [search, filter]);
  const current = Math.min(page, totalPages);

  return {
    search,
    setSearch,
    page: current,
    setPage,
    totalPages,
    total: filtered.length,
    pageRows: filtered.slice((current - 1) * pageSize, current * pageSize),
  };
}

/**
 * Spec §9 list pattern: header + primary action, stat tiles, toolbar
 * (search + filters), table (cards on mobile), pagination, and the
 * loading / error / empty states.
 */
export function ListPage<T extends { id: number }>({
  title,
  description,
  actions,
  stats,
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  columns,
  rows,
  rowHref,
  loading,
  error,
  onRetry,
  empty,
  page,
  totalPages,
  onPageChange,
  total,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  stats?: ListStat[];
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  columns: AppTableColumn<T>[];
  rows: T[];
  rowHref?: (row: T) => string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty: { title: string; description?: string; action?: ReactNode };
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  total: number;
}) {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={title} description={description} actions={actions} />

      {stats?.length ? (
        <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <StatTile key={s.label} label={s.label} value={loading ? "—" : s.value} hint={s.hint} icon={s.icon} />
          ))}
        </section>
      ) : null}

      <Card bodyClassName="flex flex-col gap-3 p-3 sm:p-4">
        <DataToolbar search={search} onSearchChange={onSearchChange} searchPlaceholder={searchPlaceholder} filters={filters} />
        {error ? (
          <ErrorBlock title={`Couldn't load ${title.toLowerCase()}`} description="Check your connection and try again." onRetry={onRetry} />
        ) : loading ? (
          <SkeletonRows rows={8} />
        ) : (
          <>
            <AppTable
              columns={columns}
              rows={rows}
              onRowClick={rowHref ? (row) => router.push(rowHref(row)) : undefined}
              empty={
                <EmptyState
                  title={search ? "No matches" : empty.title}
                  description={search ? `Nothing matches "${search}". Try a different search.` : empty.description}
                  action={search ? undefined : empty.action}
                />
              }
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-muted)]">{total === 1 ? "1 result" : `${total} results`}</p>
              <PaginationBar page={page} totalPages={totalPages} onPageChange={onPageChange} className="border-0 pt-0" />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
