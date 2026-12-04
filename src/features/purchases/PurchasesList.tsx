"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { HandCoins, PackagePlus, Plus, Truck } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, Money, Select, type AppTableColumn } from "@/components/ui";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { purchaseDue, usePurchasesListQuery, type Purchase } from "./api";

const FILTERS = [
  { value: "all", label: "All purchases" },
  { value: "paid", label: "Paid" },
  { value: "owed", label: "Owed" },
] as const;
type FilterValue = (typeof FILTERS)[number]["value"];

export function PurchasesList() {
  const { data, isLoading, isError, refetch } = usePurchasesListQuery();
  const { allowed } = useSession();
  const [payment, setPayment] = useState<FilterValue>("all");

  const filter = useCallback(
    (p: Purchase) => payment === "all" || (payment === "owed" ? purchaseDue(p) > 0 : purchaseDue(p) === 0),
    [payment],
  );
  const searchText = useCallback(
    (p: Purchase) => [p.purchaseNo, p.Suppliers?.name, p.Suppliers?.phone, ...p.PurchasesItems.map((i) => i.Products?.name)].filter(Boolean).join(" "),
    [],
  );
  const list = useListState(data, { searchText, filter });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const bought = rows.reduce((sum, p) => sum + Number(p.totalAmount), 0);
    const paid = rows.reduce((sum, p) => sum + Number(p.totalPaid), 0);
    const owedRows = rows.filter((p) => purchaseDue(p) > 0);
    return [
      { label: "Purchases", value: formatNumber(rows.length), icon: <Truck className="h-4 w-4" /> },
      { label: "Total bought", value: formatMoney(bought), icon: <PackagePlus className="h-4 w-4" /> },
      { label: "Paid", value: formatMoney(paid) },
      {
        label: "Owed to suppliers",
        value: <span className={owedRows.length ? "text-[var(--warning)]" : undefined}>{formatMoney(owedRows.reduce((sum, p) => sum + purchaseDue(p), 0))}</span>,
        hint: `${owedRows.length} not fully paid`,
        icon: <HandCoins className="h-4 w-4" />,
      },
    ];
  }, [data]);

  const columns: AppTableColumn<Purchase>[] = [
    { key: "no", header: "Purchase", render: (p) => <span className="font-mono text-xs text-[var(--accent)]">{p.purchaseNo}</span> },
    { key: "supplier", header: "Supplier", render: (p) => p.Suppliers?.name ?? "—" },
    { key: "date", header: "Date", render: (p) => formatDate(p.createdAt) },
    { key: "items", header: "Items", align: "right", hideOnMobile: true, render: (p) => formatNumber(p.PurchasesItems.reduce((n, i) => n + i.quantity, 0)) },
    { key: "amount", header: "Amount", align: "right", render: (p) => <Money value={p.totalAmount} /> },
    {
      key: "owed",
      header: "Owed",
      align: "right",
      hideOnMobile: true,
      render: (p) => (purchaseDue(p) > 0 ? <Money value={purchaseDue(p)} tone="warning" /> : <span className="text-[var(--text-subtle)]">—</span>),
    },
    { key: "dueDate", header: "Due date", hideOnMobile: true, render: (p) => formatDate(p.dueDate) },
    {
      key: "status",
      header: "Payment",
      render: (p) => (purchaseDue(p) > 0 ? <Badge tone="warning">Owed</Badge> : <Badge tone="success">Paid</Badge>),
    },
  ];

  const newPurchase = allowed("purchaseWrite") ? (
    <Link href="/purchase/new">
      <Button>
        <Plus className="h-4 w-4" /> New purchase
      </Button>
    </Link>
  ) : undefined;

  return (
    <ListPage
      title="Purchases"
      description="Stock bought from suppliers, and what's still owed."
      actions={newPurchase}
      stats={stats}
      search={list.search}
      onSearchChange={list.setSearch}
      searchPlaceholder="Purchase number, supplier, phone or product"
      filters={
        <Select aria-label="Payment" value={payment} onChange={(e) => setPayment(e.target.value as FilterValue)} className="w-40">
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </Select>
      }
      columns={columns}
      rows={list.pageRows}
      rowHref={(p) => `/purchase/${p.id}`}
      loading={isLoading}
      error={isError}
      onRetry={refetch}
      empty={{ title: "No purchases yet", description: "Record stock bought from a supplier to see it here.", action: newPurchase }}
      page={list.page}
      totalPages={list.totalPages}
      onPageChange={list.setPage}
      total={list.total}
    />
  );
}
