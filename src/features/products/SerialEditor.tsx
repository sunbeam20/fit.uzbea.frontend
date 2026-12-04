"use client";

import { useMemo, useState } from "react";
import { ClipboardPaste, ListChecks, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Badge, Button, Field, Input, Modal, Select, Textarea, cn } from "@/components/ui";
import { statusTone } from "@/lib/statusTone";
import { serialStatusLabel, type ProductType, type SerialStatus, type SupplierOption, type Warranty } from "./api";

/** One editable serial. Prices stay strings while typing; `id` / `status` are set for serials already saved. */
export type SerialRow = {
  key: string;
  id?: number;
  status?: SerialStatus;
  serial: string;
  purchasePrice: string;
  wholesalePrice: string;
  retailPrice: string;
  productType: ProductType;
  warranty: Warranty;
  supplierId: string;
};

export type RowField = "serial" | "purchasePrice" | "wholesalePrice" | "retailPrice";
export type RowErrors = Record<string, Partial<Record<RowField, string>>>;

let keySeq = 0;
export const newRowKey = () => `row-${++keySeq}`;

export const blankRow = (over: Partial<SerialRow> = {}): SerialRow => ({
  key: newRowKey(),
  serial: "",
  purchasePrice: "",
  wholesalePrice: "",
  retailPrice: "",
  productType: "New",
  warranty: "No",
  supplierId: "",
  ...over,
});

/** Trimmed serials that appear more than once in the list. */
export function duplicateSerials(rows: SerialRow[]): Set<string> {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const r of rows) {
    const s = r.serial.trim();
    if (!s) continue;
    if (seen.has(s)) dups.add(s);
    seen.add(s);
  }
  return dups;
}

const PRICE_FIELDS: { field: Exclude<RowField, "serial">; label: string }[] = [
  { field: "purchasePrice", label: "Purchase" },
  { field: "wholesalePrice", label: "Wholesale" },
  { field: "retailPrice", label: "Retail" },
];

/**
 * Serial list for a serialized product: add, remove and paste rows, with
 * duplicates flagged as you type. Saved serials keep their status (shown
 * read-only); only Available ones can be removed, and the server may still
 * refuse one that is on a purchase or sale.
 */
export function SerialEditor({
  rows,
  onChange,
  removed,
  onRemovedChange,
  errors,
  onClearError,
  takenElsewhere,
  suppliers,
  editing,
}: {
  rows: SerialRow[];
  onChange: (rows: SerialRow[]) => void;
  /** Saved serials taken out of the list; they are deleted on save. */
  removed: SerialRow[];
  onRemovedChange: (rows: SerialRow[]) => void;
  errors: RowErrors;
  onClearError: (key: string, field: RowField) => void;
  /** Serials the server reported as belonging to another product. */
  takenElsewhere: Set<string>;
  suppliers: SupplierOption[];
  editing: boolean;
}) {
  const [batch, setBatch] = useState<null | "paste" | "apply">(null);
  const dups = useMemo(() => duplicateSerials(rows), [rows]);

  const update = (key: string, patch: Partial<SerialRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function removeRow(row: SerialRow) {
    onChange(rows.filter((r) => r.key !== row.key));
    if (row.id) onRemovedChange([...removed, row]);
  }

  function serialError(row: SerialRow): string | undefined {
    const s = row.serial.trim();
    if (s && dups.has(s)) return "Duplicate serial in this list";
    if (s && takenElsewhere.has(s)) return "Already used by another product";
    return errors[row.key]?.serial;
  }

  const available = rows.filter((r) => !r.status || r.status === "Available").length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--text-muted)]">
          {rows.length} {rows.length === 1 ? "serial" : "serials"}
          {editing ? ` · ${available} available` : ""}
          {dups.size ? <span className="ml-2 font-medium text-[var(--danger)]">· {dups.size} duplicated</span> : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setBatch("paste")}>
            <ClipboardPaste className="h-3.5 w-3.5" /> Paste serials
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setBatch("apply")} disabled={!rows.length}>
            <ListChecks className="h-3.5 w-3.5" /> Set for all rows
          </Button>
          <Button size="sm" onClick={() => onChange([...rows, blankRow(lastDefaults(rows))])}>
            <Plus className="h-3.5 w-3.5" /> Add serial
          </Button>
        </div>
      </div>

      {rows.length ? (
        <div className="ui-table-wrap overflow-x-auto">
          <table className="ui-table">
            <thead>
              <tr>
                <th className="w-8">#</th>
                <th>Serial</th>
                {editing ? <th>Status</th> : null}
                {PRICE_FIELDS.map((p) => (
                  <th key={p.field} className="text-right">
                    {p.label} (৳)
                  </th>
                ))}
                <th>Condition</th>
                <th>Warranty</th>
                <th>Supplier</th>
                <th>
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const n = i + 1;
                const sErr = serialError(row);
                const locked = !!row.status && row.status !== "Available";
                return (
                  <tr key={row.key} className="align-top">
                    <td className="pt-4 text-xs tabular-nums text-[var(--text-muted)]">{n}</td>
                    <td className="min-w-44">
                      <Input
                        aria-label={`Serial ${n}`}
                        aria-invalid={sErr ? true : undefined}
                        value={row.serial}
                        readOnly={!!row.id}
                        title={row.id ? "Saved serials can't be renamed. Remove it and add the new serial instead." : undefined}
                        onChange={(e) => {
                          update(row.key, { serial: e.target.value });
                          onClearError(row.key, "serial");
                        }}
                        className={cn("font-mono", sErr && "border-[var(--danger)]", row.id !== undefined && "bg-[var(--bg-muted)]")}
                      />
                      {sErr ? <p className="mt-1 text-xs text-[var(--danger)]">{sErr}</p> : null}
                    </td>
                    {editing ? (
                      <td className="pt-3.5">
                        {row.status ? <Badge tone={statusTone(row.status)}>{serialStatusLabel(row.status)}</Badge> : <Badge tone="info">New</Badge>}
                      </td>
                    ) : null}
                    {PRICE_FIELDS.map((p) => {
                      const err = errors[row.key]?.[p.field];
                      return (
                        <td key={p.field} className="min-w-28">
                          <Input
                            aria-label={`Serial ${n} ${p.label.toLowerCase()} price`}
                            aria-invalid={err ? true : undefined}
                            type="number"
                            min={0}
                            step={1}
                            inputMode="numeric"
                            value={row[p.field]}
                            onChange={(e) => {
                              update(row.key, { [p.field]: e.target.value });
                              onClearError(row.key, p.field);
                            }}
                            className={cn("text-right tabular-nums", err && "border-[var(--danger)]")}
                          />
                          {err ? <p className="mt-1 text-xs text-[var(--danger)]">{err}</p> : null}
                        </td>
                      );
                    })}
                    <td className="min-w-32">
                      <Select aria-label={`Serial ${n} condition`} value={row.productType} onChange={(e) => update(row.key, { productType: e.target.value as ProductType })}>
                        <option value="New">New</option>
                        <option value="PreOwned">Pre-owned</option>
                      </Select>
                    </td>
                    <td className="min-w-24">
                      <Select aria-label={`Serial ${n} warranty`} value={row.warranty} onChange={(e) => update(row.key, { warranty: e.target.value as Warranty })}>
                        <option value="No">No</option>
                        <option value="Yes">Yes</option>
                      </Select>
                    </td>
                    <td className="min-w-40">
                      <SupplierSelect label={`Serial ${n} supplier`} value={row.supplierId} suppliers={suppliers} onChange={(v) => update(row.key, { supplierId: v })} />
                    </td>
                    <td>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={locked ? `Serial ${row.serial} is ${serialStatusLabel(row.status!)} and can't be removed` : `Remove serial ${n}`}
                        title={locked ? `${serialStatusLabel(row.status!)} serials can't be removed` : "Remove"}
                        disabled={locked}
                        onClick={() => removeRow(row)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-[var(--radius)] border border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--text-muted)]">
          No serials yet. Add them one by one, or paste a list.
        </p>
      )}

      {removed.length ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] bg-[var(--warning-muted)] px-3 py-2 text-sm">
          <p className="text-[var(--text)]">
            Deleted on save: <span className="font-mono text-xs">{removed.map((r) => r.serial).join(", ")}</span>
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              onChange([...rows, ...removed]);
              onRemovedChange([]);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restore
          </Button>
        </div>
      ) : null}

      {batch ? (
        <BatchDialog
          mode={batch}
          suppliers={suppliers}
          existing={rows}
          onClose={() => setBatch(null)}
          onPaste={(added) => onChange([...rows, ...added])}
          onApply={(patch) => onChange(rows.map((r) => ({ ...r, ...patch })))}
        />
      ) : null}
    </div>
  );
}

/** New rows copy the last row's prices and options, so typing a run of similar serials is quick. */
function lastDefaults(rows: SerialRow[]): Partial<SerialRow> {
  const last = rows[rows.length - 1];
  if (!last) return {};
  const { purchasePrice, wholesalePrice, retailPrice, productType, warranty, supplierId } = last;
  return { purchasePrice, wholesalePrice, retailPrice, productType, warranty, supplierId };
}

function SupplierSelect({
  label,
  value,
  suppliers,
  onChange,
  emptyLabel = "No supplier",
  ...rest
}: {
  label?: string;
  value: string;
  suppliers: SupplierOption[];
  onChange: (value: string) => void;
  emptyLabel?: string;
  id?: string;
}) {
  return (
    <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      <option value="">{emptyLabel}</option>
      {suppliers.map((s) => (
        <option key={s.id} value={String(s.id)}>
          {s.name}
        </option>
      ))}
    </Select>
  );
}

type BatchValues = {
  purchasePrice: string;
  wholesalePrice: string;
  retailPrice: string;
  productType: "" | ProductType;
  warranty: "" | Warranty;
  supplierId: string;
};

/**
 * "paste": one serial per line, with the prices / options for the new rows.
 * "apply": set the filled-in values on every row (blank = leave as is).
 */
function BatchDialog({
  mode,
  suppliers,
  existing,
  onClose,
  onPaste,
  onApply,
}: {
  mode: "paste" | "apply";
  suppliers: SupplierOption[];
  existing: SerialRow[];
  onClose: () => void;
  onPaste: (rows: SerialRow[]) => void;
  onApply: (patch: Partial<SerialRow>) => void;
}) {
  const paste = mode === "paste";
  const [text, setText] = useState("");
  const [values, setValues] = useState<BatchValues>(
    paste
      ? { purchasePrice: "", wholesalePrice: "", retailPrice: "", productType: "New", warranty: "No", supplierId: "" }
      : { purchasePrice: "", wholesalePrice: "", retailPrice: "", productType: "", warranty: "", supplierId: "" },
  );
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<BatchValues>) => setValues((v) => ({ ...v, ...patch }));

  const lines = useMemo(() => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), [text]);
  const already = useMemo(() => new Set(existing.map((r) => r.serial.trim())), [existing]);
  const fresh = useMemo(() => [...new Set(lines)].filter((s) => !already.has(s)), [lines, already]);
  const skipped = lines.length - fresh.length;

  function badPrice(): string | null {
    for (const [field, label] of [
      ["purchasePrice", "Purchase price"],
      ["wholesalePrice", "Wholesale price"],
      ["retailPrice", "Retail price"],
    ] as const) {
      const v = values[field];
      if (v !== "" && !(Number(v) >= 0)) return `${label} can't be negative`;
    }
    return null;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const priceError = badPrice();
    if (priceError) return setError(priceError);
    if (paste) {
      if (!fresh.length) return setError(lines.length ? "Every serial you pasted is already in the list" : "Paste at least one serial");
      onPaste(
        fresh.map((serial) =>
          blankRow({
            serial,
            purchasePrice: values.purchasePrice,
            wholesalePrice: values.wholesalePrice,
            retailPrice: values.retailPrice,
            productType: values.productType || "New",
            warranty: values.warranty || "No",
            supplierId: values.supplierId,
          }),
        ),
      );
    } else {
      const patch: Partial<SerialRow> = {};
      if (values.purchasePrice !== "") patch.purchasePrice = values.purchasePrice;
      if (values.wholesalePrice !== "") patch.wholesalePrice = values.wholesalePrice;
      if (values.retailPrice !== "") patch.retailPrice = values.retailPrice;
      if (values.productType) patch.productType = values.productType;
      if (values.warranty) patch.warranty = values.warranty;
      if (values.supplierId) patch.supplierId = values.supplierId;
      if (!Object.keys(patch).length) return setError("Fill in at least one value to set");
      onApply(patch);
    }
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={paste ? "Paste serials" : "Set for all rows"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="serial-batch-form">
            {!paste ? "Apply to all rows" : fresh.length ? `Add ${fresh.length} serial${fresh.length === 1 ? "" : "s"}` : "Add serials"}
          </Button>
        </>
      }
    >
      <form id="serial-batch-form" onSubmit={submit} className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="text-sm text-[var(--danger)]">
            {error}
          </p>
        ) : null}
        {paste ? (
          <Field
            label="Serial numbers"
            hint={
              lines.length
                ? `${fresh.length} new${skipped ? `, ${skipped} skipped (blank repeats or already in the list)` : ""}`
                : "One per line. Repeats and serials already in the list are skipped."
            }
          >
            {(p) => (
              <Textarea
                {...p}
                rows={8}
                className="font-mono"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError(null);
                }}
                autoFocus
              />
            )}
          </Field>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">Blank fields are left as they are. Values apply to every row, including saved serials.</p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PRICE_FIELDS.map((f) => (
            <Field key={f.field} label={`${f.label} price (৳)`}>
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={values[f.field]}
                  onChange={(e) => {
                    set({ [f.field]: e.target.value });
                    setError(null);
                  }}
                />
              )}
            </Field>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Condition">
            {(p) => (
              <Select {...p} value={values.productType} onChange={(e) => set({ productType: e.target.value as BatchValues["productType"] })}>
                {paste ? null : <option value="">Leave as is</option>}
                <option value="New">New</option>
                <option value="PreOwned">Pre-owned</option>
              </Select>
            )}
          </Field>
          <Field label="Warranty">
            {(p) => (
              <Select {...p} value={values.warranty} onChange={(e) => set({ warranty: e.target.value as BatchValues["warranty"] })}>
                {paste ? null : <option value="">Leave as is</option>}
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </Select>
            )}
          </Field>
          <Field label="Supplier">
            {(p) => (
              <SupplierSelect id={p.id} value={values.supplierId} suppliers={suppliers} onChange={(v) => set({ supplierId: v })} emptyLabel={paste ? "No supplier" : "Leave as is"} />
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}
