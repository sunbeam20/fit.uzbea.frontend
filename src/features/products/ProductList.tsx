"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Boxes, Package, PackageX, Plus, RefreshCw, Tags, TriangleAlert } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, ConfirmDialog, Modal, Money, Select, useToast, type AppTableColumn } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import {
  LOW_STOCK,
  PRODUCT_STATUSES,
  serialPriceRange,
  useProductCategoryOptionsQuery,
  useProductReconcileMutation,
  useProductsListQuery,
  type Product,
  type ReconcileResult,
} from "./api";
import { PriceRange } from "./PriceRange";

export function ProductList() {
  const { data, isLoading, isError, refetch } = useProductsListQuery();
  const { data: categories = [] } = useProductCategoryOptionsQuery();
  const { allowed } = useSession();
  const toast = useToast();
  const [reconcile, reconciling] = useProductReconcileMutation();

  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [confirmReconcile, setConfirmReconcile] = useState(false);
  const [result, setResult] = useState<ReconcileResult | null>(null);

  const filter = useCallback(
    (p: Product) => (category === "all" || String(p.category_id) === category) && (status === "all" || p.status === status),
    [category, status],
  );
  const searchText = useCallback(
    (p: Product) => [p.productCode, p.name, p.specification, ...p.productSerials.map((s) => s.serial)].filter(Boolean).join(" "),
    [],
  );
  const list = useListState(data, { searchText, filter });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const low = rows.filter((p) => p.status === "Active" && p.quantity < LOW_STOCK).length;
    const unavailable = rows.filter((p) => p.status === "Unavailable").length;
    return [
      { label: "Products", value: formatNumber(rows.length), hint: `${rows.filter((p) => p.useIndividualSerials).length} serialized`, icon: <Package className="h-4 w-4" /> },
      { label: "Units in stock", value: formatNumber(rows.reduce((n, p) => n + p.quantity, 0)), icon: <Boxes className="h-4 w-4" /> },
      {
        label: "Low stock",
        value: <span className={low ? "text-[var(--warning)]" : undefined}>{formatNumber(low)}</span>,
        hint: `Active, under ${LOW_STOCK} units`,
        icon: <TriangleAlert className="h-4 w-4" />,
      },
      { label: "Unavailable", value: formatNumber(unavailable), icon: <PackageX className="h-4 w-4" /> },
    ];
  }, [data]);

  async function onReconcile() {
    try {
      const res = await reconcile().unwrap();
      setConfirmReconcile(false);
      if (res.fixed > 0) setResult(res);
      else toast.success(`Checked ${res.checked} serialized products. Every stock count already matched.`);
    } catch (err) {
      setConfirmReconcile(false);
      toast.error(apiErrorMessage(err, "Couldn't reconcile stock."));
    }
  }

  const columns: AppTableColumn<Product>[] = [
    { key: "code", header: "Code", render: (p) => <span className="font-mono text-xs text-[var(--accent)]">{p.productCode}</span> },
    {
      key: "name",
      header: "Product",
      render: (p) => (
        <div className="min-w-0">
          <p className="font-medium text-[var(--text)]">{p.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{p.Categories?.name ?? "No category"}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      hideOnMobile: true,
      render: (p) => <Badge tone={p.useIndividualSerials ? "accent" : "neutral"}>{p.useIndividualSerials ? "Serialized" : "Bulk"}</Badge>,
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      render: (p) =>
        p.quantity < LOW_STOCK ? (
          <span className="inline-flex items-center gap-1 font-medium text-[var(--warning)]">
            <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
            {formatNumber(p.quantity)}
            <span className="sr-only">(low stock)</span>
          </span>
        ) : (
          formatNumber(p.quantity)
        ),
    },
    {
      key: "price",
      header: "Retail price",
      align: "right",
      render: (p) =>
        p.useIndividualSerials ? (
          <PriceRange range={serialPriceRange(p)} />
        ) : (
          <Money value={p.retailPrice} />
        ),
    },
    { key: "status", header: "Status", render: (p) => <Badge tone={statusTone(p.status)}>{p.status}</Badge> },
  ];

  const addProduct = allowed("productWrite") ? (
    <Link href="/product/new">
      <Button>
        <Plus className="h-4 w-4" /> Add product
      </Button>
    </Link>
  ) : undefined;

  return (
    <>
      <ListPage
        title="Products"
        description="Stock on hand, prices and serials for everything you sell."
        actions={
          <>
            {allowed("masterDataWrite") ? (
              <Link href="/settings?tab=categories">
                <Button variant="ghost">
                  <Tags className="h-4 w-4" /> Categories
                </Button>
              </Link>
            ) : null}
            {allowed("inventoryReconcile") ? (
              <Button variant="secondary" onClick={() => setConfirmReconcile(true)}>
                <RefreshCw className="h-4 w-4" /> Reconcile stock
              </Button>
            ) : null}
            {addProduct}
          </>
        }
        stats={stats}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Name, code, specification or serial"
        filters={
          <>
            <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-44">
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
              <option value="all">All statuses</option>
              {PRODUCT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </>
        }
        columns={columns}
        rows={list.pageRows}
        rowHref={(p) => `/product/${p.id}`}
        loading={isLoading}
        error={isError}
        onRetry={refetch}
        empty={{ title: "No products yet", description: "Add a product, or receive one through a purchase.", action: addProduct }}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        total={list.total}
      />

      <ConfirmDialog
        open={confirmReconcile}
        title="Reconcile stock?"
        tone="primary"
        description="For every serialized product, the stock count is set to the number of its Available serials. Bulk products are not touched, and no serial changes status."
        confirmLabel="Reconcile"
        busy={reconciling.isLoading}
        onConfirm={onReconcile}
        onCancel={() => setConfirmReconcile(false)}
      />

      <Modal
        open={result !== null}
        onClose={() => setResult(null)}
        title="Stock reconciled"
        size="md"
        footer={<Button onClick={() => setResult(null)}>Done</Button>}
      >
        {result ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-[var(--text-muted)]">
              Checked {result.checked} serialized products and fixed {result.fixed}. Their stock now equals their Available serials.
            </p>
            <div className="overflow-x-auto">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="text-right">Was</th>
                    <th className="text-right">Now</th>
                  </tr>
                </thead>
                <tbody>
                  {result.changes.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/product/${c.id}`} className="text-[var(--accent)] hover:underline">
                          {c.name}
                        </Link>
                      </td>
                      <td className="text-right tabular-nums">{formatNumber(c.before)}</td>
                      <td className="text-right font-medium tabular-nums">{formatNumber(c.after)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
