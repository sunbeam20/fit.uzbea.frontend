"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Boxes, Barcode } from "lucide-react";
import { useSession } from "@/components/shell/useSession";
import { Button, Card, EmptyState, ErrorBlock, Field, Input, PageHeader, Select, Skeleton, Textarea, cn, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import {
  useProductByIdQuery,
  useProductCategoryOptionsQuery,
  useProductCreateMutation,
  useProductSupplierOptionsQuery,
  useProductUpdateMutation,
  type Product,
  type ProductInput,
} from "./api";
import { SerialEditor, blankRow, duplicateSerials, newRowKey, type RowErrors, type RowField, type SerialRow } from "./SerialEditor";

type FormErrors = Partial<Record<"name" | "category" | "quantity" | "retailPrice" | "serials", string>>;

/** /product/new */
export function ProductCreate() {
  return (
    <Guard backHref="/product" backLabel="Products">
      <ProductForm />
    </Guard>
  );
}

/** /product/[id]/edit */
export function ProductEdit({ id }: { id: number }) {
  const { data, isLoading, isError, error, refetch } = useProductByIdQuery(id);
  const notFound = isError && (error as { status?: number })?.status === 404;
  const back = { backHref: `/product/${id}`, backLabel: data?.name ?? "Product" };
  return (
    <Guard {...back}>
      {isLoading ? (
        <FormSkeleton />
      ) : notFound ? (
        <EmptyState title="Product not found" description="It may have been removed, or the link is wrong." />
      ) : isError || !data ? (
        <ErrorBlock title="Couldn't load this product" description="Check your connection and try again." onRetry={refetch} />
      ) : (
        // Keyed so a different product starts from fresh state.
        <ProductForm key={data.id} product={data} />
      )}
    </Guard>
  );
}

function Guard({ backHref, backLabel, children }: { backHref: string; backLabel: string; children: React.ReactNode }) {
  const { ready, allowed } = useSession();
  return (
    <div className="flex flex-col gap-5">
      <Link href={backHref} className="inline-flex items-center gap-1.5 self-start text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> {backLabel}
      </Link>
      {!ready ? (
        <FormSkeleton />
      ) : !allowed("productWrite") ? (
        <EmptyState title="You can't edit products" description="Ask an admin, manager or inventory user to make this change." />
      ) : (
        children
      )}
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-56" />
      <Skeleton className="h-40" />
    </div>
  );
}

function rowsFrom(product?: Product): SerialRow[] {
  return (product?.productSerials ?? []).map((s) => ({
    key: newRowKey(),
    id: s.id,
    status: s.status,
    serial: s.serial,
    purchasePrice: String(s.purchasePrice),
    wholesalePrice: String(s.wholesalePrice),
    retailPrice: String(s.retailPrice),
    productType: s.productType,
    warranty: s.warranty,
    supplierId: s.supplier_id ? String(s.supplier_id) : "",
  }));
}

const isWhole = (v: string) => v.trim() !== "" && Number.isInteger(Number(v));

function ProductForm({ product }: { product?: Product }) {
  const editing = !!product;
  const router = useRouter();
  const toast = useToast();
  const { data: categories = [], isLoading: loadingCategories } = useProductCategoryOptionsQuery();
  const { data: suppliers = [] } = useProductSupplierOptionsQuery();
  const [createProduct, creating] = useProductCreateMutation();
  const [updateProduct, updating] = useProductUpdateMutation();
  const saving = creating.isLoading || updating.isLoading;

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product ? String(product.category_id) : "");
  const [specification, setSpecification] = useState(product?.specification ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [serialized, setSerialized] = useState(product?.useIndividualSerials ?? false);
  const [quantity, setQuantity] = useState(product && !product.useIndividualSerials ? String(product.quantity) : "0");
  const [retailPrice, setRetailPrice] = useState(product?.retailPrice != null ? String(product.retailPrice) : "");
  const [rows, setRows] = useState<SerialRow[]>(() => (product?.useIndividualSerials ? rowsFrom(product) : [blankRow()]));
  const [removed, setRemoved] = useState<SerialRow[]>([]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [rowErrors, setRowErrors] = useState<RowErrors>({});
  const [takenElsewhere, setTakenElsewhere] = useState<Set<string>>(new Set());
  const [serverError, setServerError] = useState<string | null>(null);

  const clearError = (field: keyof FormErrors) => setErrors((e) => ({ ...e, [field]: undefined }));
  const clearRowError = (key: string, field: RowField) =>
    setRowErrors((all) => (all[key]?.[field] ? { ...all, [key]: { ...all[key], [field]: undefined } } : all));

  /** Same rules as the backend's productCreate / productUpdate schemas. */
  function validate(): boolean {
    const next: FormErrors = {};
    const nextRows: RowErrors = {};
    if (!name.trim()) next.name = "Name is required";
    if (!categoryId) next.category = "Category is required";
    if (serialized) {
      if (!rows.length) next.serials = "At least one serial is required for serialized products";
      for (const r of rows) {
        const e: RowErrors[string] = {};
        if (!r.serial.trim()) e.serial = "Serial number is required";
        for (const [field, label] of [
          ["purchasePrice", "Purchase price"],
          ["wholesalePrice", "Wholesale price"],
          ["retailPrice", "Retail price"],
        ] as const) {
          const v = r[field];
          if (v.trim() === "") e[field] = `${label} is required`;
          else if (!Number.isFinite(Number(v))) e[field] = `${label} must be a number`;
          else if (Number(v) < 0) e[field] = `${label} can't be negative`;
        }
        if (Object.keys(e).length) nextRows[r.key] = e;
      }
      if (duplicateSerials(rows).size) next.serials = "Duplicate serial numbers found. Each serial can be listed once.";
    } else {
      if (quantity.trim() === "") next.quantity = "Quantity is required";
      else if (!isWhole(quantity)) next.quantity = "Quantity must be a whole number";
      else if (Number(quantity) < 0) next.quantity = "Quantity can't be negative";
      if (retailPrice.trim() === "") next.retailPrice = "Retail price is required";
      else if (!(Number(retailPrice) > 0)) next.retailPrice = "Retail price must be greater than 0";
    }
    if (Object.keys(nextRows).length && !next.serials) next.serials = "Fix the highlighted serials";
    setErrors(next);
    setRowErrors(nextRows);
    return Object.keys(next).length === 0;
  }

  function body(): ProductInput {
    const base = {
      name: name.trim(),
      category_id: Number(categoryId),
      specification: specification.trim() || null,
      description: description.trim() || null,
      useIndividualSerials: serialized,
    };
    if (!serialized) return { ...base, quantity: Number(quantity), retailPrice: Math.round(Number(retailPrice)) };
    return {
      ...base,
      serials: rows.map((r) => ({
        serial: r.serial.trim(),
        purchasePrice: Math.round(Number(r.purchasePrice)),
        wholesalePrice: Math.round(Number(r.wholesalePrice)),
        retailPrice: Math.round(Number(r.retailPrice)),
        productType: r.productType,
        warranty: r.warranty,
        supplier_id: r.supplierId ? Number(r.supplierId) : null,
      })),
    };
  }

  /** Put the server's field errors (zod paths like "serials.2.retailPrice") and duplicate list on the form. */
  function showServerError(err: unknown) {
    setServerError(apiErrorMessage(err, "Couldn't save the product."));
    const data = (err as { data?: { errors?: unknown; duplicates?: unknown } })?.data;
    if (Array.isArray(data?.duplicates)) setTakenElsewhere(new Set(data.duplicates.map(String)));
    if (Array.isArray(data?.errors)) {
      const next: FormErrors = {};
      const nextRows: RowErrors = {};
      for (const issue of data.errors as { field?: string; message?: string }[]) {
        const [head, index, field] = String(issue.field ?? "").split(".");
        const message = issue.message ?? "Invalid value";
        if (head === "name") next.name = message;
        else if (head === "category_id") next.category = message;
        else if (head === "quantity") next.quantity = message;
        else if (head === "retailPrice") next.retailPrice = message;
        else if (head === "serials" && index !== undefined && rows[Number(index)]) {
          const key = rows[Number(index)].key;
          if (field === "serial" || field === "purchasePrice" || field === "wholesalePrice" || field === "retailPrice") {
            nextRows[key] = { ...nextRows[key], [field]: message };
          } else next.serials = message;
        } else if (head === "serials") next.serials = message;
      }
      setErrors(next);
      setRowErrors(nextRows);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setTakenElsewhere(new Set());
    if (!validate()) return;
    try {
      if (product) {
        const saved = await updateProduct({ id: product.id, body: body() }).unwrap();
        toast.success(`${saved.productCode} updated`);
        router.push(`/product/${product.id}`);
      } else {
        const saved = await createProduct(body()).unwrap();
        toast.success(`${saved.productCode} added`);
        router.push(`/product/${saved.id}`);
      }
    } catch (err) {
      showServerError(err);
    }
  }

  const switchingToBulk = editing && product.useIndividualSerials && !serialized;
  const switchingToSerials = editing && !product.useIndividualSerials && serialized;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <PageHeader
        title={editing ? `Edit ${product.name}` : "Add product"}
        description={editing ? `${product.productCode} · changes are saved when you press Save.` : "The product code is assigned when you save."}
      />

      {serverError ? (
        <div role="alert" className="rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--danger-muted)] px-4 py-3 text-sm text-[var(--danger)]">
          <p className="font-medium">{serverError}</p>
          {takenElsewhere.size ? (
            <p className="mt-1 text-[var(--text)]">
              Already used: <span className="font-mono text-xs">{[...takenElsewhere].join(", ")}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <Card title="Details">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name}>
            {(p) => (
              <Input
                {...p}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearError("name");
                }}
                autoFocus={!editing}
              />
            )}
          </Field>
          <Field
            label="Category"
            error={errors.category}
            hint={
              categories.length || loadingCategories ? undefined : (
                <>
                  No categories yet.{" "}
                  <Link href="/settings?tab=categories" className="text-[var(--accent)] hover:underline">
                    Add one in Settings
                  </Link>
                  .
                </>
              )
            }
          >
            {(p) => (
              <Select
                {...p}
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  clearError("category");
                }}
              >
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Specification" hint="Model, size, colour… Searchable in lists and the POS." className="sm:col-span-2">
            {(p) => <Input {...p} value={specification} onChange={(e) => setSpecification(e.target.value)} />}
          </Field>
          <Field label="Description" className="sm:col-span-2">
            {(p) => <Textarea {...p} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />}
          </Field>
        </div>
      </Card>

      <Card
        title="Stock and pricing"
        description={serialized ? "Each unit has its own serial and prices. Stock is the number of Available serials." : "One price for every unit; stock is a plain count."}
      >
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Stock tracking" className="inline-flex self-start rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-muted)] p-0.5">
            {[
              { value: false, label: "Bulk", icon: Boxes },
              { value: true, label: "Serialized", icon: Barcode },
            ].map((opt) => {
              const on = serialized === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setSerialized(opt.value);
                    setErrors({});
                  }}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius)-2px)] px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                    on ? "bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-sm)]" : "text-[var(--text-muted)] hover:text-[var(--text)]",
                  )}
                >
                  <opt.icon className="h-4 w-4" aria-hidden /> {opt.label}
                </button>
              );
            })}
          </div>

          {switchingToBulk ? (
            <p className="rounded-[var(--radius)] bg-[var(--warning-muted)] px-3 py-2 text-sm text-[var(--text)]">
              Switching to bulk deletes all {product.productSerials.length} serials. It&apos;s refused if any serial is sold, in service or on a purchase or sale.
            </p>
          ) : null}
          {switchingToSerials ? (
            <p className="rounded-[var(--radius)] bg-[var(--info-muted)] px-3 py-2 text-sm text-[var(--text)]">
              The current count of {product.quantity} is replaced by the serials you list here.
            </p>
          ) : null}

          {serialized ? (
            <>
              {errors.serials ? (
                <p role="alert" className="text-sm text-[var(--danger)]">
                  {errors.serials}
                </p>
              ) : null}
              <SerialEditor
                rows={rows}
                onChange={(next) => {
                  setRows(next);
                  clearError("serials");
                }}
                removed={removed}
                onRemovedChange={setRemoved}
                errors={rowErrors}
                onClearError={clearRowError}
                takenElsewhere={takenElsewhere}
                suppliers={suppliers}
                editing={editing}
              />
            </>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Quantity in stock" error={errors.quantity} hint="0 is fine; purchases add to it.">
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => {
                      setQuantity(e.target.value);
                      clearError("quantity");
                    }}
                  />
                )}
              </Field>
              <Field label="Retail price (৳)" error={errors.retailPrice}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={retailPrice}
                    onChange={(e) => {
                      setRetailPrice(e.target.value);
                      clearError("retailPrice");
                    }}
                  />
                )}
              </Field>
            </div>
          )}
        </div>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Link href={editing ? `/product/${product.id}` : "/product"}>
          <Button variant="secondary">Cancel</Button>
        </Link>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : editing ? "Save changes" : "Add product"}
        </Button>
      </div>
    </form>
  );
}
