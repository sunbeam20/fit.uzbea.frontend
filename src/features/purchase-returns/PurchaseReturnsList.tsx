"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";
import { Boxes, HandCoins, Plus, Undo2 } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Button, Money, type AppTableColumn } from "@/components/ui";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { returnGoodsValue, usePurchaseReturnsListQuery, type PurchaseReturn } from "./api";

export function PurchaseReturnsList() {
  const { data, isLoading, isError, refetch } = usePurchaseReturnsListQuery();
  const { allowed } = useSession();

  const searchText = useCallback(
    (r: PurchaseReturn) => [r.return_number, r.original_invoice, r.supplier_name, r.supplier_phone, r.reason, ...r.items.map((i) => i.product_name)].filter(Boolean).join(" "),
    [],
  );
  const list = useListState(data, { searchText });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const units = rows.reduce((n, r) => n + r.items.reduce((m, i) => m + i.quantity, 0), 0);
    return [
      { label: "Returns", value: formatNumber(rows.length), icon: <Undo2 className="h-4 w-4" /> },
      { label: "Units sent back", value: formatNumber(units), icon: <Boxes className="h-4 w-4" /> },
      { label: "Goods value", value: formatMoney(rows.reduce((sum, r) => sum + returnGoodsValue(r), 0)) },
      { label: "Refunded by suppliers", value: formatMoney(rows.reduce((sum, r) => sum + Number(r.total_amount), 0)), icon: <HandCoins className="h-4 w-4" /> },
    ];
  }, [data]);

  const columns: AppTableColumn<PurchaseReturn>[] = [
    { key: "no", header: "Return", render: (r) => <span className="font-mono text-xs text-[var(--accent)]">{r.return_number}</span> },
    { key: "purchase", header: "Purchase", hideOnMobile: true, render: (r) => <span className="font-mono text-xs">{r.original_invoice || "—"}</span> },
    { key: "supplier", header: "Supplier", render: (r) => r.supplier_name },
    { key: "date", header: "Date", render: (r) => formatDate(r.created_at) },
    { key: "units", header: "Units", align: "right", hideOnMobile: true, render: (r) => formatNumber(r.items.reduce((n, i) => n + i.quantity, 0)) },
    { key: "refund", header: "Refund", align: "right", render: (r) => <Money value={r.total_amount} /> },
    {
      key: "reason",
      header: "Reason",
      hideOnMobile: true,
      render: (r) => (
        <span className="block max-w-xs truncate text-[var(--text-muted)]" title={r.reason ?? undefined}>
          {r.reason || "—"}
        </span>
      ),
    },
  ];

  const newReturn = allowed("purchaseWrite") ? (
    <Link href="/purchasereturn/new">
      <Button>
        <Plus className="h-4 w-4" /> New return
      </Button>
    </Link>
  ) : undefined;

  return (
    <ListPage
      title="Purchase returns"
      description="Goods sent back to suppliers. Returned stock leaves inventory."
      actions={newReturn}
      stats={stats}
      search={list.search}
      onSearchChange={list.setSearch}
      searchPlaceholder="Return or purchase number, supplier, product or reason"
      columns={columns}
      rows={list.pageRows}
      rowHref={(r) => `/purchasereturn/${r.id}`}
      loading={isLoading}
      error={isError}
      onRetry={refetch}
      empty={{ title: "No purchase returns yet", description: "Start a return from a purchase to send goods back to the supplier.", action: newReturn }}
      page={list.page}
      totalPages={list.totalPages}
      onPageChange={list.setPage}
      total={list.total}
    />
  );
}
