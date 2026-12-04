"use client";

import { useMemo, useState } from "react";
import { Button, Input, Modal } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { PosProduct, PosSerial } from "./api";

/** Choose which units of a serialized product to sell (spec §6.4 step 1). */
export function SerialPicker({
  product,
  taken,
  onAdd,
  onClose,
}: {
  product: PosProduct;
  /** Serials already in the cart. */
  taken: Set<string>;
  onAdd: (serials: PosSerial[]) => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState("");
  const [chosen, setChosen] = useState<Set<number>>(new Set());

  const available = useMemo(
    () => product.productSerials.filter((s) => !taken.has(s.serial)).filter((s) => s.serial.toLowerCase().includes(filter.trim().toLowerCase())),
    [product.productSerials, taken, filter],
  );

  const toggle = (id: number) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const add = () => onAdd(product.productSerials.filter((s) => chosen.has(s.id)));

  return (
    <Modal
      open
      onClose={onClose}
      title={`Choose units · ${product.name}`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={add} disabled={chosen.size === 0}>
            Add {chosen.size || ""} to cart
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {product.productSerials.length > 6 ? (
          <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter serials" aria-label="Filter serials" autoFocus />
        ) : null}
        {available.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">No more units available{filter ? " for that filter" : ""}.</p>
        ) : (
          <fieldset className="flex flex-col divide-y divide-[var(--border)] rounded-[var(--radius-lg)] border border-[var(--border)]">
            <legend className="sr-only">Available units</legend>
            {available.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-[var(--bg-muted)]">
                <input type="checkbox" checked={chosen.has(s.id)} onChange={() => toggle(s.id)} className="h-4 w-4 accent-[var(--accent)]" />
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-sm text-[var(--text)]">{s.serial}</span>
                  <span className="block text-xs text-[var(--text-muted)]">
                    {s.productType === "PreOwned" ? "Pre-owned" : "New"} · {s.warranty === "Yes" ? "Warranty" : "No warranty"}
                  </span>
                </span>
                <span className="text-sm font-medium tabular-nums">{formatMoney(s.retailPrice)}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
    </Modal>
  );
}
