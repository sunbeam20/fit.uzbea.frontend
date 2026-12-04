"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useSession } from "@/components/shell/useSession";
import { Button, Card, EmptyState, ErrorBlock, Field, Input, Money, PageHeader, Skeleton, SkeletonRows, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatMoney } from "@/lib/format";
import { usePurchaseAvailableSerialsQuery, usePurchaseByIdQuery, type Purchase } from "@/features/purchases/api";
import { PurchasePicker } from "./PurchasePicker";
import { usePurchaseReturnCreateMutation, usePurchaseReturnsListQuery, type PurchaseReturnCreate } from "./api";

/** One returnable product of the purchase (lines of the same product are merged, as the backend does). */
type Returnable = {
  productId: number;
  name: string;
  code: string;
  serialized: boolean;
  bought: number;
  returned: number;
  left: number;
  unitPrice: number;
  /**
   * Available serials received on this purchase, or null when its lines have
   * no linked serials (older purchases): then any Available serial of the product.
   */
  ownSerials: { id: number; serial: string }[] | null;
};

type RowState = { quantity: string; price: string; serials: string[] };
type RowErrors = { quantity?: string; price?: string; serials?: string };

/** New purchase return (spec §6.7): pick the purchase, then what goes back, its serials, and the refund. */
export function PurchaseReturnForm({ purchaseId }: { purchaseId?: number }) {
  const { allowed } = useSession();
  const [pickedId, setPickedId] = useState<number | null>(purchaseId ?? null);

  const back = (
    <Link href="/purchasereturn" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
      <ArrowLeft className="h-4 w-4" /> Purchase returns
    </Link>
  );

  if (!allowed("purchaseWrite")) {
    return (
      <div className="flex flex-col gap-5">
        {back}
        <EmptyState title="You can't record purchase returns" description="Ask a manager or the purchase team to record this return." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {back}
      <PageHeader title="New purchase return" description="Returned goods leave stock when you save." />
      {pickedId ? (
        <ReturnEditor key={pickedId} purchaseId={pickedId} onChangePurchase={() => setPickedId(null)} />
      ) : (
        <Card title="Purchase" className="max-w-2xl">
          <PurchasePicker onPick={(p) => setPickedId(p.id)} />
        </Card>
      )}
    </div>
  );
}

function ReturnEditor({ purchaseId, onChangePurchase }: { purchaseId: number; onChangePurchase: () => void }) {
  const { data: purchase, isLoading, isError, error, refetch } = usePurchaseByIdQuery(purchaseId);
  const returns = usePurchaseReturnsListQuery();

  if (isLoading || returns.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (isError || returns.isError || !purchase) {
    const missing = (error as { status?: number } | undefined)?.status === 404;
    return missing ? (
      <EmptyState
        title="Purchase not found"
        description="It may have been deleted. Choose another purchase."
        action={<Button variant="secondary" onClick={onChangePurchase}>Choose a purchase</Button>}
      />
    ) : (
      <ErrorBlock
        title="Couldn't load the purchase"
        description="Check your connection and try again."
        onRetry={() => {
          refetch();
          returns.refetch();
        }}
      />
    );
  }

  const returnedSoFar = new Map<number, number>();
  for (const r of returns.data ?? []) {
    if (r.purchase_id !== purchase.id) continue;
    for (const item of r.items) returnedSoFar.set(item.product_id, (returnedSoFar.get(item.product_id) ?? 0) + item.quantity);
  }
  return <ReturnLines purchase={purchase} returnedSoFar={returnedSoFar} onChangePurchase={onChangePurchase} />;
}

function ReturnLines({ purchase, returnedSoFar, onChangePurchase }: { purchase: Purchase; returnedSoFar: Map<number, number>; onChangePurchase: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [createReturn, { isLoading }] = usePurchaseReturnCreateMutation();

  const returnables = useMemo<Returnable[]>(() => {
    const byProduct = new Map<number, Returnable>();
    for (const line of purchase.PurchasesItems) {
      const links = line.purchaseItemSerials ?? [];
      const own = links.flatMap((l) => (l.ProductSerials && l.ProductSerials.status === "Available" ? [{ id: l.ProductSerials.id, serial: l.ProductSerials.serial }] : []));
      const existing = byProduct.get(line.product_id);
      if (existing) {
        existing.bought += line.quantity;
        if (links.length) existing.ownSerials = [...(existing.ownSerials ?? []), ...own];
        continue;
      }
      byProduct.set(line.product_id, {
        productId: line.product_id,
        name: line.Products?.name ?? `Product ${line.product_id}`,
        code: line.Products?.productCode ?? "",
        serialized: Boolean(line.Products?.useIndividualSerials),
        bought: line.quantity,
        returned: 0,
        left: 0,
        unitPrice: Number(line.unitPrice),
        ownSerials: links.length ? own : null,
      });
    }
    return [...byProduct.values()].map((r) => {
      const returned = returnedSoFar.get(r.productId) ?? 0;
      return { ...r, returned, left: Math.max(0, r.bought - returned) };
    });
  }, [purchase, returnedSoFar]);

  const [rows, setRows] = useState<Record<number, RowState>>(() =>
    Object.fromEntries(returnables.map((r) => [r.productId, { quantity: "0", price: String(r.unitPrice), serials: [] }])),
  );
  const [rowErrors, setRowErrors] = useState<Record<number, RowErrors>>({});
  const [refund, setRefund] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ items?: string; refund?: string; form?: string }>({});

  const goodsValue = returnables.reduce((sum, r) => {
    const row = rows[r.productId];
    const qty = Number(row?.quantity);
    const price = Number(row?.price);
    return sum + (Number.isInteger(qty) && qty > 0 && Number.isFinite(price) && price >= 0 ? qty * Math.round(price) : 0);
  }, 0);
  // The refund follows the goods value until it's typed over.
  const refundText = refund ?? String(goodsValue);

  function patchRow(productId: number, patch: Partial<RowState>) {
    setRows((rs) => ({ ...rs, [productId]: { ...rs[productId], ...patch } }));
    setRowErrors((es) => {
      const next = { ...es[productId] };
      for (const key of Object.keys(patch)) delete next[key as keyof RowErrors];
      return { ...es, [productId]: next };
    });
    setErrors((e) => ({ ...e, items: undefined, form: undefined }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const nextRows: Record<number, RowErrors> = {};
    const items: PurchaseReturnCreate["items"] = [];
    for (const r of returnables) {
      const row = rows[r.productId];
      const qty = Number(row.quantity);
      if (row.quantity.trim() === "" || qty === 0) continue;
      const re: RowErrors = {};
      if (!Number.isInteger(qty) || qty < 0) re.quantity = "Enter a whole number";
      else if (qty > r.left) re.quantity = `Only ${r.left} can still be returned`;
      const price = Number(row.price);
      if (row.price.trim() === "" || !Number.isFinite(price) || price < 0) re.price = "Enter 0 or more";
      if (r.serialized && !re.quantity && row.serials.length !== qty) re.serials = `Choose exactly ${qty} serial${qty === 1 ? "" : "s"} (${row.serials.length} chosen)`;
      if (Object.keys(re).length) nextRows[r.productId] = re;
      else items.push({ product_id: r.productId, quantity: qty, price: Math.round(price), ...(r.serialized ? { serials: row.serials } : {}) });
    }
    const nextErrors: typeof errors = {};
    if (!items.length && !Object.keys(nextRows).length) nextErrors.items = "Enter a quantity for at least one product";
    const refundValue = Number(refundText);
    if (refundText.trim() === "" || !Number.isFinite(refundValue) || refundValue < 0) nextErrors.refund = "Enter the refund (0 is allowed)";
    setRowErrors(nextRows);
    setErrors(nextErrors);
    if (Object.keys(nextRows).length || nextErrors.items || nextErrors.refund) return;

    try {
      const created = await createReturn({
        purchase_id: purchase.id,
        supplier_id: purchase.supplier_id,
        totalPaid: Math.round(refundValue),
        note: reason.trim() || null,
        items,
      }).unwrap();
      toast.success(`${created.return_number} saved and stock sent back`);
      router.replace(`/purchasereturn/${created.id}`);
    } catch (err) {
      setErrors({ form: apiErrorMessage(err, "Couldn't save the return.") });
    }
  }

  const nothingLeft = returnables.every((r) => r.left === 0);

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
        <Card
          title={
            <span>
              Returning from <span className="font-mono text-[var(--accent)]">{purchase.purchaseNo}</span>
            </span>
          }
          description={`${purchase.Suppliers?.name ?? "—"} · bought ${formatDate(purchase.createdAt)} · ${formatMoney(purchase.totalAmount)}`}
          actions={
            <Button variant="secondary" size="sm" onClick={onChangePurchase}>
              Change
            </Button>
          }
          bodyClassName="p-0"
        >
          {nothingLeft ? (
            <div className="p-4">
              <EmptyState title="Nothing left to return" description="Everything on this purchase has already been returned." />
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--border)]">
              {returnables.map((r) => (
                <ReturnRow
                  key={r.productId}
                  item={r}
                  row={rows[r.productId]}
                  errors={rowErrors[r.productId] ?? {}}
                  supplierId={purchase.supplier_id}
                  onChange={(patch) => patchRow(r.productId, patch)}
                />
              ))}
            </ul>
          )}
          {errors.items ? <p role="alert" className="px-4 pb-3 text-sm text-[var(--danger)]">{errors.items}</p> : null}
        </Card>
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <Card title="Refund">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-muted)]">Goods value</span>
              <Money value={goodsValue} />
            </div>
            <Field label="Refund from supplier (৳)" hint="Cash or credit the supplier gives back. 0 is allowed." error={errors.refund}>
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={refundText}
                  onChange={(e) => {
                    setRefund(e.target.value);
                    setErrors((er) => ({ ...er, refund: undefined }));
                  }}
                />
              )}
            </Field>
            <Field label="Reason (optional)">
              {(p) => <Textarea {...p} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Defective, wrong item…" />}
            </Field>
            {errors.form ? <p role="alert" className="text-sm text-[var(--danger)]">{errors.form}</p> : null}
            <Button type="submit" size="lg" disabled={isLoading || nothingLeft}>{isLoading ? "Saving…" : "Save return"}</Button>
          </div>
        </Card>
      </aside>
    </form>
  );
}

function ReturnRow({
  item,
  row,
  errors,
  supplierId,
  onChange,
}: {
  item: Returnable;
  row: RowState;
  errors: RowErrors;
  supplierId: number;
  onChange: (patch: Partial<RowState>) => void;
}) {
  const qty = Number(row.quantity);
  const active = Number.isInteger(qty) && qty > 0;
  return (
    <li className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-[var(--text)]">{item.name}</p>
          <p className="font-mono text-xs text-[var(--text-muted)]">
            {item.code}
            {item.serialized ? " · serialized" : ""}
          </p>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Bought {item.bought}
          {item.returned ? ` · returned ${item.returned}` : ""} · <span className="font-medium text-[var(--text)]">{item.left} can be returned</span>
        </p>
      </div>
      {item.left > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Return qty" error={errors.quantity}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                max={item.left}
                step={1}
                inputMode="numeric"
                value={row.quantity}
                onChange={(e) => onChange({ quantity: e.target.value })}
              />
            )}
          </Field>
          <Field label="Price each (৳)" error={errors.price} hint={`Bought at ${formatMoney(item.unitPrice)}`}>
            {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={row.price} onChange={(e) => onChange({ price: e.target.value })} />}
          </Field>
        </div>
      ) : null}
      {item.serialized && active && item.left > 0 ? (
        <SerialChooser productId={item.productId} ownSerials={item.ownSerials} supplierId={supplierId} quantity={qty} selected={row.serials} error={errors.serials} onChange={(serials) => onChange({ serials })} />
      ) : null}
    </li>
  );
}

/**
 * Exact Available serials to send back (spec §5.3): the ones received on this
 * purchase, or, for older purchases without linked serials, any Available
 * serial of the product with this supplier's listed first.
 */
function SerialChooser({
  productId,
  ownSerials,
  supplierId,
  quantity,
  selected,
  error,
  onChange,
}: {
  productId: number;
  ownSerials: { id: number; serial: string }[] | null;
  supplierId: number;
  quantity: number;
  selected: string[];
  error?: string;
  onChange: (serials: string[]) => void;
}) {
  const fallback = usePurchaseAvailableSerialsQuery(productId, { skip: ownSerials !== null });
  const data = ownSerials ? ownSerials.map((s) => ({ ...s, supplier_id: supplierId })) : fallback.data;
  const isLoading = ownSerials === null && fallback.isLoading;
  const isError = ownSerials === null && fallback.isError;
  const refetch = fallback.refetch;
  const fromPurchase = ownSerials !== null;
  const [filter, setFilter] = useState("");

  const serials = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return [...(data ?? [])]
      .filter((s) => !q || s.serial.toLowerCase().includes(q))
      .sort((a, b) => Number(b.supplier_id === supplierId) - Number(a.supplier_id === supplierId) || a.serial.localeCompare(b.serial));
  }, [data, filter, supplierId]);

  function toggle(serial: string) {
    onChange(selected.includes(serial) ? selected.filter((s) => s !== serial) : [...selected, serial]);
  }

  return (
    <fieldset className="flex flex-col gap-2 rounded-[var(--radius)] bg-[var(--bg-muted)] p-3">
      <legend className="sr-only">Serials to return</legend>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="text-sm font-medium text-[var(--text)]">
          Serials to return{" "}
          <span className={selected.length === quantity ? "text-[var(--success)]" : "text-[var(--text-muted)]"}>
            ({selected.length} of {quantity} chosen)
          </span>
        </p>
        {(data?.length ?? 0) > 8 ? (
          <Field label="Filter serials" className="w-48">
            {(p) => <Input {...p} value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8" />}
          </Field>
        ) : null}
      </div>
      {isLoading ? (
        <SkeletonRows rows={3} />
      ) : isError ? (
        <ErrorBlock title="Couldn't load serials" description="Check your connection and try again." onRetry={refetch} />
      ) : !data?.length ? (
        <p className="text-sm text-[var(--danger)]">{fromPurchase ? "None of the serials received on this purchase are still in stock (Available), so it can't be returned." : "No serials of this product are in stock (Available), so it can't be returned."}</p>
      ) : (
        <ul className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
          {serials.map((s) => {
            const checked = selected.includes(s.serial);
            const full = !checked && selected.length >= quantity;
            return (
              <li key={s.id}>
                <label className={`flex items-center gap-2 rounded-[var(--radius)] px-2 py-1.5 text-sm ${full ? "opacity-50" : "cursor-pointer hover:bg-[var(--surface)]"}`}>
                  <input type="checkbox" checked={checked} disabled={full} onChange={() => toggle(s.serial)} className="accent-[var(--accent)]" />
                  <span className="font-mono text-xs text-[var(--text)]">{s.serial}</span>
                  {!fromPurchase && s.supplier_id === supplierId ? <span className="text-xs text-[var(--text-muted)]">· this supplier</span> : null}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
    </fieldset>
  );
}
