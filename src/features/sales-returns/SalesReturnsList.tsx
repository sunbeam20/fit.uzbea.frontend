"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";
import { HandCoins, PackageOpen, Plus, Undo2 } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Button, Money, type AppTableColumn } from "@/components/ui";
import { dhakaDayKey, formatDate, formatMoney, formatNumber } from "@/lib/format";
import { isWalkIn, returnGoodsValue, useSalesReturnsListQuery, type SalesReturn } from "./api";

export function SalesReturnsList() {
  const { data, isLoading, isError, refetch } = useSalesReturnsListQuery();
  const { allowed } = useSession();

  const searchText = useCallback(
    (r: SalesReturn) =>
      [r.return_number, r.original_invoice, r.customer_name, r.customer_phone, r.reason, ...r.items.map((i) => i.product_name), ...r.items.flatMap((i) => i.serials)]
        .filter(Boolean)
        .join(" "),
    [],
  );
  const list = useListState(data, { searchText });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const month = dhakaDayKey(new Date()).slice(0, 7);
    const thisMonth = rows.filter((r) => dhakaDayKey(r.created_at).startsWith(month));
    return [
      { label: "Returns", value: formatNumber(rows.length), icon: <Undo2 className="h-4 w-4" /> },
      { label: "Refunded", value: formatMoney(rows.reduce((sum, r) => sum + Number(r.total_amount), 0)), hint: "Paid back to customers", icon: <HandCoins className="h-4 w-4" /> },
      { label: "Goods taken back", value: formatMoney(rows.reduce((sum, r) => sum + returnGoodsValue(r), 0)), hint: "Taken off the sales' totals", icon: <PackageOpen className="h-4 w-4" /> },
      { label: "This month", value: formatNumber(thisMonth.length), hint: `${formatMoney(thisMonth.reduce((sum, r) => sum + Number(r.total_amount), 0))} refunded` },
    ];
  }, [data]);

  const columns: AppTableColumn<SalesReturn>[] = [
    { key: "no", header: "Return", render: (r) => <span className="font-mono text-xs text-[var(--accent)]">{r.return_number}</span> },
    { key: "sale", header: "Sale", hideOnMobile: true, render: (r) => <span className="font-mono text-xs text-[var(--text-muted)]">{r.original_invoice || "—"}</span> },
    { key: "customer", header: "Customer", render: (r) => (isWalkIn(r.customer_name) ? <span className="text-[var(--text-muted)]">Walk-in</span> : r.customer_name) },
    { key: "date", header: "Date", render: (r) => formatDate(r.created_at) },
    { key: "items", header: "Items", align: "right", hideOnMobile: true, render: (r) => formatNumber(r.items.reduce((n, i) => n + i.quantity, 0)) },
    { key: "value", header: "Goods value", align: "right", hideOnMobile: true, render: (r) => <Money value={returnGoodsValue(r)} tone="muted" /> },
    { key: "refund", header: "Refunded", align: "right", render: (r) => <Money value={r.total_amount} /> },
  ];

  const newReturn = allowed("salesWrite") ? (
    <Link href="/salesreturn/new">
      <Button>
        <Plus className="h-4 w-4" /> New return
      </Button>
    </Link>
  ) : undefined;

  return (
    <ListPage
      title="Sales returns"
      description="Goods customers brought back against a sale, and what they got back."
      actions={newReturn}
      stats={stats}
      search={list.search}
      onSearchChange={list.setSearch}
      searchPlaceholder="Return or invoice number, customer, product or serial"
      columns={columns}
      rows={list.pageRows}
      rowHref={(r) => `/salesreturn/${r.id}`}
      loading={isLoading}
      error={isError}
      onRetry={refetch}
      empty={{ title: "No returns yet", description: "Returns are made against a sale, from here or from the sale's page.", action: newReturn }}
      page={list.page}
      totalPages={list.totalPages}
      onPageChange={list.setPage}
      total={list.total}
    />
  );
}
