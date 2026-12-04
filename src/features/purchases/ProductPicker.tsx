"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Field, Input, Skeleton } from "@/components/ui";
import { usePurchaseProductSearchQuery, type PurchaseProduct } from "./api";

/** Search products by name, code or serial (GET /product/search) and pick one. */
export function ProductPicker({ onPick, error, excludeIds = [] }: { onPick: (p: PurchaseProduct) => void; error?: string | null; excludeIds?: number[] }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data, isFetching } = usePurchaseProductSearchQuery(query, { skip: query.length < 2 });
  const results = (data ?? []).filter((p) => !excludeIds.includes(p.id));
  const open = query.length >= 2;

  return (
    <div className="relative">
      <Field label="Add product" hint="Type at least 2 letters of the name, code or a serial" error={error}>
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
                  if (results.length === 1) {
                    onPick(results[0]);
                    setText("");
                  }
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
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-[var(--text-muted)]">No products match &quot;{query}&quot;.</p>
          ) : (
            <ul role="listbox" aria-label="Matching products">
              {results.map((product) => (
                <li key={product.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(product);
                      setText("");
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius)] px-3 py-2 text-left text-sm hover:bg-[var(--bg-muted)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--text)]">{product.name}</span>
                      <span className="block font-mono text-xs text-[var(--text-muted)]">
                        {product.productCode}
                        {product.useIndividualSerials ? " · serialized" : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">{product.quantity} in stock</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
