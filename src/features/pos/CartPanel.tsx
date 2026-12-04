"use client";

import { useState } from "react";
import { ChevronDown, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Button, ConfirmDialog, Input, cn } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { PosCustomer } from "./api";
import { lineGross, lineTotal, type CartLine, type useCart } from "./cart";
import { CustomerBar } from "./CustomerBar";

type Cart = ReturnType<typeof useCart>;

/** Cart: customer, lines, order discount, totals and the one primary action, Pay (spec §9). */
export function CartPanel({ cart, onPay }: { cart: Cart; onPay: () => void }) {
  const { state, dispatch, totals } = cart;
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <section aria-label="Cart" className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 border-b border-[var(--border)] p-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
            <ShoppingCart className="h-4 w-4" aria-hidden /> Cart
            {totals.units ? <span className="text-[var(--text-muted)]">· {totals.units} item{totals.units === 1 ? "" : "s"}</span> : null}
          </h2>
          {state.lines.length ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}>
              Clear
            </Button>
          ) : null}
        </div>
        <CustomerBar customer={state.customer} onChange={(c: PosCustomer | null) => dispatch({ type: "setCustomer", customer: c })} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {state.lines.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1 p-6 text-center">
            <ShoppingCart className="h-6 w-6 text-[var(--text-subtle)]" aria-hidden />
            <p className="text-sm font-medium text-[var(--text)]">Cart is empty</p>
            <p className="text-xs text-[var(--text-muted)]">Pick products on the left, or scan a barcode.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {state.lines.map((line) => (
              <CartRow key={line.key} line={line} dispatch={dispatch} />
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-[var(--border)] p-3">
        <dl className="flex flex-col gap-1 text-sm">
          <Row label="Subtotal" value={formatMoney(totals.gross)} />
          {totals.lineDiscounts ? <Row label="Line discounts" value={`− ${formatMoney(totals.lineDiscounts)}`} muted /> : null}
          <div className="flex items-center justify-between gap-3">
            <dt>
              <label htmlFor="order-discount" className="text-[var(--text-muted)]">Order discount (৳)</label>
            </dt>
            <dd>
              <Input
                id="order-discount"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={state.orderDiscount || ""}
                placeholder="0"
                onChange={(e) => dispatch({ type: "setOrderDiscount", amount: Number(e.target.value) })}
                className="h-8 w-28 text-right"
                disabled={!state.lines.length}
              />
            </dd>
          </div>
          {state.orderDiscount > totals.subtotal ? <p className="text-xs text-[var(--warning)]">Order discount is capped at the subtotal.</p> : null}
          <div className="mt-1 flex items-baseline justify-between border-t border-[var(--border)] pt-2">
            <dt className="text-base font-semibold text-[var(--text)]">Total</dt>
            <dd className="text-xl font-semibold tabular-nums text-[var(--text)]">{formatMoney(totals.total)}</dd>
          </div>
        </dl>
        <Button size="lg" className="h-12 w-full text-base" disabled={!state.lines.length} onClick={onPay}>
          Pay {state.lines.length ? formatMoney(totals.total) : ""}
          <kbd className="ml-1 hidden rounded border border-white/40 px-1 text-[10px] font-normal sm:inline">F9</kbd>
        </Button>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear the cart?"
        description="All items and the customer are removed from this sale."
        confirmLabel="Clear cart"
        onConfirm={() => {
          dispatch({ type: "clear" });
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </section>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className={cn("tabular-nums", muted ? "text-[var(--text-muted)]" : "text-[var(--text)]")}>{value}</dd>
    </div>
  );
}

function CartRow({ line, dispatch }: { line: CartLine; dispatch: Cart["dispatch"] }) {
  const [editing, setEditing] = useState(false);
  const total = lineTotal(line);

  return (
    <li className="px-3 py-2.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[var(--text)]">{line.name}</p>
          <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">{line.serial ?? line.code}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold tabular-nums text-[var(--text)]">{formatMoney(total)}</p>
          {line.discount ? <p className="text-[11px] tabular-nums text-[var(--text-muted)] line-through">{formatMoney(lineGross(line))}</p> : null}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        {line.serial === null ? (
          <div className="flex items-center rounded-[var(--radius)] border border-[var(--border)]" role="group" aria-label={`Quantity of ${line.name}`}>
            <button
              type="button"
              aria-label="One fewer"
              disabled={line.quantity <= 1}
              onClick={() => dispatch({ type: "setQuantity", key: line.key, quantity: line.quantity - 1 })}
              className="flex h-8 w-8 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              aria-label="Quantity"
              type="number"
              min={1}
              max={line.maxQuantity}
              value={line.quantity}
              onChange={(e) => dispatch({ type: "setQuantity", key: line.key, quantity: Number(e.target.value) })}
              className="h-8 w-12 border-x border-[var(--border)] bg-transparent text-center text-sm tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              aria-label="One more"
              disabled={line.quantity >= line.maxQuantity}
              onClick={() => dispatch({ type: "setQuantity", key: line.key, quantity: line.quantity + 1 })}
              className="flex h-8 w-8 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">1 unit</span>
        )}
        <span className="text-xs tabular-nums text-[var(--text-muted)]">× {formatMoney(line.unitPrice)}</span>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={editing}
          className="ml-auto flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
        >
          Price <ChevronDown className={cn("h-3 w-3 transition-transform", editing && "rotate-180")} />
        </button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-[var(--danger)]" aria-label={`Remove ${line.name}`} onClick={() => dispatch({ type: "remove", key: line.key })}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {line.serial === null && line.quantity >= line.maxQuantity ? <p className="mt-1 text-[11px] text-[var(--warning)]">That&apos;s all the stock.</p> : null}

      {editing ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs text-[var(--text-muted)]">
            Unit price (৳)
            <Input type="number" min={0} step={1} inputMode="numeric" value={line.unitPrice} onChange={(e) => dispatch({ type: "setPrice", key: line.key, unitPrice: Number(e.target.value) })} className="h-8" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--text-muted)]">
            Line discount (৳)
            <Input type="number" min={0} step={1} inputMode="numeric" value={line.discount || ""} placeholder="0" onChange={(e) => dispatch({ type: "setDiscount", key: line.key, discount: Number(e.target.value) })} className="h-8" />
          </label>
        </div>
      ) : null}
    </li>
  );
}
