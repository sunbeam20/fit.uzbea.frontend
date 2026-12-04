"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AppTable, Card, DataToolbar, EmptyState, ErrorBlock, PaginationBar, SkeletonRows, type AppTableColumn } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";

/** `value`, updated only after it stops changing for `delay` ms (search boxes). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/**
 * Field errors from an API failure: the validator's `errors: [{ field, message }]`,
 * plus messages that name one of `fields` ("…email already exists").
 * `form` is the message to show when no field matched.
 */
export function apiFieldErrors<F extends string>(err: unknown, fields: readonly F[]): { fields: Partial<Record<F, string>>; form: string | null } {
  const message = apiErrorMessage(err);
  const out: Partial<Record<F, string>> = {};
  const list = (err as { data?: { errors?: { field?: string; message?: string }[] } } | null)?.data?.errors;
  if (Array.isArray(list)) {
    for (const e of list) {
      const f = fields.find((name) => name === e.field);
      if (f && e.message && !out[f]) out[f] = e.message;
    }
  }
  if (!Object.keys(out).length) {
    const f = fields.find((name) => message.toLowerCase().includes(name.toLowerCase()));
    if (f) out[f] = message;
  }
  return { fields: out, form: Object.keys(out).length ? null : message };
}

/** Trimmed text, or null when empty (optional party fields). */
export const orNull = (value: string) => value.trim() || null;

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/**
 * One tab's list: toolbar, table (cards on mobile), loading / error / empty
 * states, result count and pagination. ListPage's body, without the page header.
 */
export function ListCard<T extends { id: number }>({
  title,
  description,
  actions,
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  columns,
  rows,
  onRowClick,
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
  description?: ReactNode;
  actions?: ReactNode;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  columns: AppTableColumn<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty: { title: string; description?: string; action?: ReactNode };
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  total: number;
}) {
  const filtered = Boolean(search.trim());
  return (
    <Card title={title} description={description} actions={actions} bodyClassName="flex flex-col gap-3 p-3 sm:p-4">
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
            onRowClick={onRowClick}
            empty={
              <EmptyState
                title={filtered ? "No matches" : empty.title}
                description={filtered ? `Nothing matches "${search.trim()}". Try a different search.` : empty.description}
                action={filtered ? undefined : empty.action}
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
  );
}

/** Row action buttons; stops the click from also opening the row. */
export function RowActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
}
