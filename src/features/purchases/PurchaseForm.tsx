"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useSession } from "@/components/shell/useSession";
import { Button, Card, EmptyState, Field, Input, Money, PageHeader, Select, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { dhakaDayKey, formatMoney } from "@/lib/format";
import { ProductPicker } from "./ProductPicker";
import { SupplierDialog } from "./SupplierDialog";
import { usePurchaseCreateMutation, usePurchaseSupplierOptionsQuery, type PurchaseCreate, type PurchaseProduct } from "./api";

type Line = {
  key: number;
  product: PurchaseProduct;
  quantity: string;
  unitPrice: string;
  serials: string;
  retailPrice: string;
  wholesalePrice: string;
  warranty: "" | "Yes" | "No";
};

type LineErrors = { quantity?: string; unitPrice?: string; serials?: string; retailPrice?: string; wholesalePrice?: string };
type Errors = { supplier?: string; dueDate?: string; items?: string; paid?: string; lines: Record<number, LineErrors> };

const splitSerials = (text: string) => text.split(/[\n,|]+/).map((s) => s.trim()).filter(Boolean);
const toInt = (v: string) => Math.round(Number(v));
const isWhole = (v: string) => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;

let nextKey = 1;

/** New purchase (spec §6.5): supplier, due date, lines that bring stock in, and what was paid up front. */
export function PurchaseForm() {
  const router = useRouter();
  const toast = useToast();
  const { allowed } = useSession();
  const suppliers = usePurchaseSupplierOptionsQuery();
  const [createPurchase, { isLoading }] = usePurchaseCreateMutation();

  const [supplierId, setSupplierId] = useState("");
  const [dueDate, setDueDate] = useState(() => dhakaDayKey(new Date()));
  const [note, setNote] = useState("");
  const [paid, setPaid] = useState("0");
  const [lines, setLines] = useState<Line[]>([]);
  const [errors, setErrors] = useState<Errors>({ lines: {} });
  const [formError, setFormError] = useState<string | null>(null);
  const [newSupplier, setNewSupplier] = useState(false);

  const total = useMemo(
    () => lines.reduce((sum, l) => sum + (isWhole(l.quantity) && isWhole(l.unitPrice) ? toInt(l.quantity) * toInt(l.unitPrice) : 0), 0),
    [lines],
  );
  const paidValue = isWhole(paid) ? toInt(paid) : 0;
  const owed = Math.max(0, total - paidValue);

  function addProduct(product: PurchaseProduct) {
    setLines((ls) => [
      ...ls,
      { key: nextKey++, product, quantity: "1", unitPrice: "", serials: "", retailPrice: "", wholesalePrice: "", warranty: "" },
    ]);
    setErrors((e) => ({ ...e, items: undefined }));
  }

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    setErrors((e) => {
      const lineErrors = { ...e.lines[key] };
      for (const field of Object.keys(patch)) delete lineErrors[field as keyof LineErrors];
      return { ...e, lines: { ...e.lines, [key]: lineErrors } };
    });
  }

  function validate(): Errors {
    const next: Errors = { lines: {} };
    if (!supplierId) next.supplier = "Choose a supplier";
    if (!dueDate) next.dueDate = "Due date is required";
    if (lines.length === 0) next.items = "Add at least one product";
    const seen = new Set<string>();
    for (const l of lines) {
      const le: LineErrors = {};
      const qty = Number(l.quantity);
      if (!Number.isInteger(qty) || qty <= 0) le.quantity = "Enter a whole number above 0";
      if (!isWhole(l.unitPrice)) le.unitPrice = "Enter a price (0 or more)";
      if (l.product.useIndividualSerials) {
        const serials = splitSerials(l.serials);
        if (serials.length && Number.isInteger(qty) && serials.length !== qty) {
          le.serials = `${serials.length} serial${serials.length === 1 ? "" : "s"} for a quantity of ${qty}. Enter ${qty}, or leave blank to auto-generate.`;
        }
        for (const s of serials) {
          if (seen.has(s) && !le.serials) le.serials = `Serial ${s} is listed more than once`;
          seen.add(s);
        }
        if (l.retailPrice && !isWhole(l.retailPrice)) le.retailPrice = "Enter 0 or more";
        if (l.wholesalePrice && !isWhole(l.wholesalePrice)) le.wholesalePrice = "Enter 0 or more";
      }
      if (Object.keys(le).length) next.lines[l.key] = le;
    }
    if (!isWhole(paid)) next.paid = "Enter 0 or more";
    else if (paidValue > total) next.paid = `Can't be more than the total (${formatMoney(total)})`;
    return next;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next = validate();
    setErrors(next);
    if (next.supplier || next.dueDate || next.items || next.paid || Object.keys(next.lines).length) return;

    const body: PurchaseCreate = {
      supplier_id: Number(supplierId),
      dueDate,
      totalAmount: total,
      totalPaid: paidValue,
      note: note.trim() || null,
      items: lines.map((l) => {
        const serial = l.product.useIndividualSerials;
        return {
          product_id: l.product.id,
          quantity: toInt(l.quantity),
          unitPrice: toInt(l.unitPrice),
          ...(serial
            ? {
                serials: splitSerials(l.serials),
                ...(l.retailPrice ? { retailPrice: toInt(l.retailPrice) } : {}),
                ...(l.wholesalePrice ? { wholesalePrice: toInt(l.wholesalePrice) } : {}),
                ...(l.warranty ? { warranty: l.warranty } : {}),
              }
            : {}),
        };
      }),
    };
    try {
      const { purchase } = await createPurchase(body).unwrap();
      toast.success(`${purchase.purchaseNo} saved and stock received`);
      router.replace(`/purchase/${purchase.id}`);
    } catch (err) {
      setFormError(apiErrorMessage(err, "Couldn't save the purchase."));
    }
  }

  const back = (
    <Link href="/purchase" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
      <ArrowLeft className="h-4 w-4" /> Purchases
    </Link>
  );

  if (!allowed("purchaseWrite")) {
    return (
      <div className="flex flex-col gap-5">
        {back}
        <EmptyState title="You can't record purchases" description="Ask a manager or the purchase team to record this purchase." />
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {back}
      <PageHeader title="New purchase" description="Received stock is added to inventory when you save." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <Card title="Supplier">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Supplier" error={errors.supplier ?? (suppliers.isError ? "Couldn't load suppliers" : null)}>
                {(p) => (
                  <div className="flex gap-2">
                    <Select
                      {...p}
                      value={supplierId}
                      disabled={suppliers.isLoading}
                      onChange={(e) => {
                        setSupplierId(e.target.value);
                        setErrors((er) => ({ ...er, supplier: undefined }));
                      }}
                    >
                      <option value="">{suppliers.isLoading ? "Loading…" : "Choose a supplier"}</option>
                      {(suppliers.data ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.phone}
                        </option>
                      ))}
                    </Select>
                    {allowed("masterDataWrite") ? (
                      <Button variant="secondary" onClick={() => setNewSupplier(true)}>
                        <Plus className="h-4 w-4" /> New
                      </Button>
                    ) : null}
                  </div>
                )}
              </Field>
              <Field label="Due date" hint="When the balance should be paid" error={errors.dueDate}>
                {(p) => (
                  <Input
                    {...p}
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setErrors((er) => ({ ...er, dueDate: undefined }));
                    }}
                  />
                )}
              </Field>
            </div>
          </Card>

          <Card title="Items" description="Unit price is what you pay the supplier for one.">
            <div className="flex flex-col gap-4">
              <ProductPicker onPick={addProduct} error={errors.items} excludeIds={lines.map((l) => l.product.id)} />
              {lines.length ? (
                <ul className="flex flex-col divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)]">
                  {lines.map((l) => (
                    <LineEditor key={l.key} line={l} errors={errors.lines[l.key] ?? {}} onChange={(patch) => updateLine(l.key, patch)} onRemove={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No items yet. Search for a product above to add it.</p>
              )}
            </div>
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <Card title="Payment">
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Total</dt>
                  <dd className="text-base font-semibold"><Money value={total} /></dd>
                </div>
              </dl>
              <Field label="Amount paid now (৳)" error={errors.paid} hint="0 if nothing was paid yet">
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={paid}
                    onChange={(e) => {
                      setPaid(e.target.value);
                      setErrors((er) => ({ ...er, paid: undefined }));
                    }}
                  />
                )}
              </Field>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-muted)]">Owed to supplier</span>
                <Money value={owed} tone={owed > 0 ? "warning" : "default"} />
              </div>
              <Field label="Notes (optional)">
                {(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
              </Field>
              {formError ? <p role="alert" className="text-sm text-[var(--danger)]">{formError}</p> : null}
              <Button type="submit" size="lg" disabled={isLoading}>{isLoading ? "Saving…" : "Save purchase"}</Button>
            </div>
          </Card>
        </aside>
      </div>

      {newSupplier ? (
        <SupplierDialog
          onClose={() => setNewSupplier(false)}
          onCreated={(s) => {
            setSupplierId(String(s.id));
            setErrors((er) => ({ ...er, supplier: undefined }));
            setNewSupplier(false);
          }}
        />
      ) : null}
    </form>
  );
}

function LineEditor({ line, errors, onChange, onRemove }: { line: Line; errors: LineErrors; onChange: (patch: Partial<Line>) => void; onRemove: () => void }) {
  const lineTotal = isWhole(line.quantity) && isWhole(line.unitPrice) ? toInt(line.quantity) * toInt(line.unitPrice) : 0;
  const serialCount = splitSerials(line.serials).length;
  return (
    <li className="flex flex-col gap-3 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-[var(--text)]">{line.product.name}</p>
          <p className="font-mono text-xs text-[var(--text-muted)]">
            {line.product.productCode}
            {line.product.useIndividualSerials ? " · serialized" : ""}
          </p>
        </div>
        <Button variant="ghost" size="icon" aria-label={`Remove ${line.product.name}`} onClick={onRemove}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Quantity" error={errors.quantity}>
          {(p) => <Input {...p} type="number" min={1} step={1} inputMode="numeric" value={line.quantity} onChange={(e) => onChange({ quantity: e.target.value })} />}
        </Field>
        <Field label="Unit price (৳)" error={errors.unitPrice}>
          {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={line.unitPrice} onChange={(e) => onChange({ unitPrice: e.target.value })} />}
        </Field>
        <div className="col-span-2 flex flex-col justify-end gap-1.5 sm:col-span-1 sm:items-end">
          <span className="text-sm font-medium text-[var(--text)]">Line total</span>
          <span className="flex h-9 items-center font-semibold"><Money value={lineTotal} /></span>
        </div>
      </div>
      {line.product.useIndividualSerials ? (
        <div className="grid grid-cols-1 gap-3 rounded-[var(--radius)] bg-[var(--bg-muted)] p-3 sm:grid-cols-3">
          <Field
            label="Serials (optional)"
            className="sm:col-span-3"
            error={errors.serials}
            hint={serialCount ? `${serialCount} entered` : "One per line. Leave blank and the system generates them."}
          >
            {(p) => <Textarea {...p} rows={3} className="font-mono" value={line.serials} onChange={(e) => onChange({ serials: e.target.value })} />}
          </Field>
          <Field label="Retail price (৳)" error={errors.retailPrice} hint="Blank: product price">
            {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={line.retailPrice} onChange={(e) => onChange({ retailPrice: e.target.value })} />}
          </Field>
          <Field label="Wholesale price (৳)" error={errors.wholesalePrice} hint="Blank: unit price">
            {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={line.wholesalePrice} onChange={(e) => onChange({ wholesalePrice: e.target.value })} />}
          </Field>
          <Field label="Warranty">
            {(p) => (
              <Select {...p} value={line.warranty} onChange={(e) => onChange({ warranty: e.target.value as Line["warranty"] })}>
                <option value="">Not set (No)</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </Select>
            )}
          </Field>
        </div>
      ) : null}
    </li>
  );
}
