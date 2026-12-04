"use client";

import { forwardRef, useEffect, useMemo, useState } from "react";
import { PackageX, ScanBarcode, Search } from "lucide-react";
import { EmptyState, ErrorBlock, Input, Skeleton, cn } from "@/components/ui";
import { formatMoney, formatNumber } from "@/lib/format";
import { usePosCatalogQuery, usePosProductSearchQuery, type PosProduct } from "./api";

function useDebounced<T>(value: T, ms = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function priceLabel(p: PosProduct) {
  if (!p.useIndividualSerials) return formatMoney(p.retailPrice ?? 0);
  const prices = p.productSerials.map((s) => s.retailPrice);
  if (!prices.length) return "—";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`;
}

export function stockOf(p: PosProduct) {
  return p.useIndividualSerials ? p.productSerials.length : p.quantity;
}

/**
 * Product search + grid. Typing searches (name, code, serial); Enter on a
 * code or serial looks it up exactly (barcode scanners type + Enter).
 */
export const Catalog = forwardRef<
  HTMLInputElement,
  { onPick: (product: PosProduct) => void; onScan: (code: string) => Promise<boolean>; inCart: (productId: number) => number }
>(function Catalog({ onPick, onScan, inCart }, searchRef) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const debounced = useDebounced(query.trim());
  const catalog = usePosCatalogQuery();
  const search = usePosProductSearchQuery(debounced, { skip: debounced.length < 2 });
  const searching = debounced.length >= 2;
  const source = searching ? search : catalog;

  const products = useMemo(
    () => (source.data ?? []).filter((p) => p.status === "Active").filter((p) => !category || p.Categories?.name === category),
    [source.data, category],
  );
  const categories = useMemo(
    () => [...new Set((catalog.data ?? []).map((p) => p.Categories?.name).filter((c): c is string => Boolean(c)))].sort(),
    [catalog.data],
  );

  async function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || !query.trim()) return;
    e.preventDefault();
    if (await onScan(query.trim())) setQuery("");
  }

  return (
    <section aria-label="Products" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden />
        <Input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search products, or scan a barcode / serial and press Enter"
          aria-label="Search products or scan a barcode"
          className="h-11 pl-9 pr-24 text-base"
          autoComplete="off"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 text-xs text-[var(--text-subtle)] sm:flex">
          <ScanBarcode className="h-3.5 w-3.5" aria-hidden /> Press <kbd className="rounded border border-[var(--border)] px-1">/</kbd>
        </span>
      </div>

      {!searching && categories.length > 1 ? (
        <div role="group" aria-label="Category" className="flex gap-2 overflow-x-auto pb-1">
          {[null, ...categories].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                category === c
                  ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]",
              )}
            >
              {c ?? "All"}
            </button>
          ))}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {source.isError ? (
          <ErrorBlock title="Couldn't load products" description="Check your connection and try again." onRetry={source.refetch} />
        ) : source.isLoading || source.isFetching && !source.data ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<PackageX className="h-6 w-6" />}
            title={searching ? "No products match" : "No products in stock"}
            description={searching ? `Nothing matches "${debounced}".` : "Products with stock show up here."}
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => {
              const stock = stockOf(p);
              const already = inCart(p.id);
              const soldOut = stock - already <= 0;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => onPick(p)}
                    className={cn(
                      "ui-surface flex h-full w-full flex-col gap-1 p-3 text-left transition-colors",
                      soldOut ? "cursor-not-allowed opacity-60" : "hover:border-[var(--accent)] focus-visible:border-[var(--accent)] focus-visible:outline-none",
                    )}
                  >
                    <span className="line-clamp-2 text-sm font-medium text-[var(--text)]">{p.name}</span>
                    <span className="font-mono text-[11px] text-[var(--text-subtle)]">{p.productCode}</span>
                    <span className="mt-auto flex items-end justify-between gap-2 pt-1">
                      <span className="text-sm font-semibold tabular-nums text-[var(--text)]">{priceLabel(p)}</span>
                      <span className={cn("text-[11px] tabular-nums", stock <= 3 ? "text-[var(--warning)]" : "text-[var(--text-muted)]")}>
                        {soldOut ? "None left" : `${formatNumber(stock - already)} left`}
                        {p.useIndividualSerials ? " · serial" : ""}
                      </span>
                    </span>
                    {already ? <span className="text-[11px] font-medium text-[var(--accent)]">{already} in cart</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
});
