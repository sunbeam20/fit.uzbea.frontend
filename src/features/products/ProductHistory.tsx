"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { AppTable, Badge, Card, EmptyState, ErrorBlock, Money, SkeletonRows, cn, type AppTableColumn } from "@/components/ui";
import { formatDate, formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import {
  useProductExchangeHistoryQuery,
  useProductPurchaseHistoryQuery,
  useProductSalesHistoryQuery,
  useProductSalesReturnHistoryQuery,
  type ExchangeHistoryRow,
  type PurchaseHistoryRow,
  type SaleHistoryRow,
  type SalesReturnHistoryRow,
} from "./api";

const TABS = [
  { id: "sales", label: "Sales" },
  { id: "purchases", label: "Purchases" },
  { id: "returns", label: "Sales returns" },
  { id: "exchanges", label: "Exchanges" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Document number, linked to its page when the row carries the document's id. */
const docNo = (base: string, r: { invoiceNumber?: string | null; documentId?: number | null }) =>
  r.documentId ? (
    <Link href={`${base}/${r.documentId}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-[var(--accent)] hover:underline">
      {r.invoiceNumber ?? `#${r.documentId}`}
    </Link>
  ) : (
    <span className="font-mono text-xs text-[var(--accent)]">{r.invoiceNumber ?? "—"}</span>
  );
const serialCol = <T extends { serial?: string | null }>(): AppTableColumn<T> => ({
  key: "serial",
  header: "Serial",
  hideOnMobile: true,
  render: (r) => (r.serial ? <span className="font-mono text-xs">{r.serial}</span> : <span className="text-[var(--text-subtle)]">—</span>),
});
const qtyCol = <T extends { quantity: number }>(): AppTableColumn<T> => ({ key: "qty", header: "Qty", align: "right", render: (r) => formatNumber(r.quantity) });
const totalCol = <T extends { total: number }>(): AppTableColumn<T> => ({ key: "total", header: "Total", align: "right", render: (r) => <Money value={r.total} /> });
const dateCol = <T extends { date: string }>(): AppTableColumn<T> => ({ key: "date", header: "Date", render: (r) => formatDate(r.date) });

/** Sales / purchases / returns / exchanges of one product, one tab at a time (each loads when first opened). */
export function ProductHistory({ productId, serialized }: { productId: number; serialized: boolean }) {
  const [tab, setTab] = useState<Tab>("sales");
  const [seen, setSeen] = useState<Set<Tab>>(new Set(["sales"]));
  const baseId = useId();

  const sales = useProductSalesHistoryQuery(productId, { skip: !seen.has("sales") });
  const purchases = useProductPurchaseHistoryQuery(productId, { skip: !seen.has("purchases") });
  const returns = useProductSalesReturnHistoryQuery(productId, { skip: !seen.has("returns") });
  const exchanges = useProductExchangeHistoryQuery(productId, { skip: !seen.has("exchanges") });

  function open(next: Tab) {
    setTab(next);
    setSeen((s) => (s.has(next) ? s : new Set(s).add(next)));
  }

  const saleColumns: AppTableColumn<SaleHistoryRow>[] = [
    dateCol(),
    { key: "no", header: "Invoice", render: (r) => docNo("/sale", r) },
    { key: "customer", header: "Customer", render: (r) => r.customer ?? <span className="text-[var(--text-muted)]">Walk-in</span> },
    ...(serialized ? [serialCol<SaleHistoryRow>()] : []),
    qtyCol(),
    { key: "price", header: "Price", align: "right", hideOnMobile: true, render: (r) => <Money value={r.price} /> },
    totalCol(),
    { key: "status", header: "Status", hideOnMobile: true, render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
  ];
  const purchaseColumns: AppTableColumn<PurchaseHistoryRow>[] = [
    dateCol(),
    { key: "no", header: "Purchase", render: (r) => docNo("/purchase", r) },
    { key: "supplier", header: "Supplier", render: (r) => r.supplier ?? "—" },
    ...(serialized ? [serialCol<PurchaseHistoryRow>()] : []),
    qtyCol(),
    { key: "price", header: "Unit cost", align: "right", hideOnMobile: true, render: (r) => <Money value={r.price} /> },
    totalCol(),
  ];
  const returnColumns: AppTableColumn<SalesReturnHistoryRow>[] = [
    dateCol(),
    { key: "no", header: "Return", render: (r) => docNo("/salesreturn", r) },
    { key: "customer", header: "Customer", render: (r) => r.customer ?? <span className="text-[var(--text-muted)]">Walk-in</span> },
    ...(serialized ? [serialCol<SalesReturnHistoryRow>()] : []),
    qtyCol(),
    { key: "price", header: "Price", align: "right", hideOnMobile: true, render: (r) => <Money value={r.price} /> },
    totalCol(),
  ];
  const exchangeColumns: AppTableColumn<ExchangeHistoryRow>[] = [
    dateCol(),
    { key: "no", header: "Exchange", render: (r) => docNo("/exchange", r) },
    { key: "customer", header: "Customer", hideOnMobile: true, render: (r) => r.customer ?? <span className="text-[var(--text-muted)]">Walk-in</span> },
    {
      key: "direction",
      header: "This product",
      render: (r) =>
        r.isOldProduct ? (
          <span>
            <Badge tone="info">Came back</Badge> <span className="text-xs text-[var(--text-muted)]">for {r.newProductName ?? "—"}</span>
          </span>
        ) : (
          <span>
            <Badge tone="accent">Went out</Badge> <span className="text-xs text-[var(--text-muted)]">for {r.oldProductName ?? "—"}</span>
          </span>
        ),
    },
    ...(serialized ? [serialCol<ExchangeHistoryRow>()] : []),
    qtyCol(),
    {
      key: "price",
      header: "Price",
      align: "right",
      hideOnMobile: true,
      render: (r) => (r.price != null ? <Money value={r.price} /> : <span className="text-[var(--text-subtle)]">—</span>),
    },
    totalCol(),
  ];

  const panel = (() => {
    const q = { sales, purchases, returns, exchanges }[tab];
    if (q.isError) return <ErrorBlock title="Couldn't load this history" description="Check your connection and try again." onRetry={q.refetch} />;
    if (q.isLoading || !q.data) return <SkeletonRows rows={4} />;
    const empty = <EmptyState title={`No ${TABS.find((t) => t.id === tab)!.label.toLowerCase()} yet`} description="Documents with this product show up here." />;
    const key = (_r: unknown, i: number) => i;
    switch (tab) {
      case "sales":
        return <AppTable columns={saleColumns} rows={sales.data ?? []} getKey={key} empty={empty} />;
      case "purchases":
        return <AppTable columns={purchaseColumns} rows={purchases.data ?? []} getKey={key} empty={empty} />;
      case "returns":
        return <AppTable columns={returnColumns} rows={returns.data ?? []} getKey={key} empty={empty} />;
      case "exchanges":
        return <AppTable columns={exchangeColumns} rows={exchanges.data ?? []} getKey={key} empty={empty} />;
    }
  })();

  return (
    <Card title="History" bodyClassName="flex flex-col gap-3 p-3 sm:p-4">
      <div role="tablist" aria-label="Product history" className="flex flex-wrap gap-1 border-b border-[var(--border)] print:hidden">
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${baseId}-${t.id}`}
              aria-selected={on}
              aria-controls={`${baseId}-panel`}
              onClick={() => open(t.id)}
              className={cn(
                "-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                on ? "border-[var(--accent)] text-[var(--text)]" : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${tab}`}>
        {panel}
      </div>
    </Card>
  );
}
