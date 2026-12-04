"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Field, Input, Skeleton } from "@/components/ui";
import { useExchangeProductSearchQuery, type ExchangeProduct } from "./api";

/** Search the replacement product (GET /product/search). Inactive or out-of-stock products can't be picked. */
export function ExchangeProductPicker({ label, onPick, error }: { label: string; onPick: (p: ExchangeProduct) => void; error?: string | null }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data, isFetching, isError } = useExchangeProductSearchQuery(query, { skip: query.length < 2 });
  const results = data ?? [];
  const pickable = (p: ExchangeProduct) => p.status === "Active" && p.quantity > 0;
  const open = query.length >= 2;

  function pick(p: ExchangeProduct) {
    onPick(p);
    setText("");
  }

  return (
    <div className="relative">
      <Field label={label} hint="Type at least 2 letters of the name, code or a serial" error={error}>
        {(p) => (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden />
            <Input
              {...p}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setText("");
                if (e.key === "Enter") {
                  e.preventDefault();
                  const ok = results.filter(pickable);
                  if (ok.length === 1) pick(ok[0]);
                }
              }}
              placeholder="Search products"
              className="pl-9"
              autoComplete="off"
            />
          </div>
        )}
      </Field>
      {open ? (
        <div className="ui-surface absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto p-1 shadow-[var(--shadow-lg)]">
          {isFetching && !data ? (
            <div className="flex flex-col gap-1 p-1">
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          ) : isError ? (
            <p className="px-3 py-2 text-sm text-[var(--danger)]">Couldn&apos;t search products. Try again.</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-[var(--text-muted)]">No products match &quot;{query}&quot;.</p>
          ) : (
            <ul role="listbox" aria-label="Matching products">
              {results.map((product) => {
                const ok = pickable(product);
                return (
                  <li key={product.id} role="option" aria-selected={false} aria-disabled={!ok}>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => pick(product)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius)] px-3 py-2 text-left text-sm hover:bg-[var(--bg-muted)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-[var(--text)]">{product.name}</span>
                        <span className="block font-mono text-xs text-[var(--text-muted)]">
                          {product.productCode}
                          {product.useIndividualSerials ? " · serialized" : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-[var(--text-muted)]">
                        {product.status !== "Active" ? "Not active" : product.quantity > 0 ? `${product.quantity} in stock` : "Out of stock"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
