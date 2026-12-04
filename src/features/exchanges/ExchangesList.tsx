"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Plus } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Button, Money, type AppTableColumn } from "@/components/ui";
import { isWalkIn } from "@/features/sales-returns/api";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { useExchangesListQuery, type Exchange } from "./api";
import { NetMoney } from "./NetMoney";

export function ExchangesList() {
  const { data, isLoading, isError, refetch } = useExchangesListQuery();
  const { allowed } = useSession();

  const searchText = useCallback(
    (e: Exchange) =>
      [
        e.exchange_number,
        e.original_invoice,
        e.customer_name,
        e.customer_phone,
        e.reason,
        ...e.items.flatMap((i) => [i.old_product_name, i.new_product_name, ...i.old_serials, ...i.new_serials]),
      ]
        .filter(Boolean)
        .join(" "),
    [],
  );
  const list = useListState(data, { searchText });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const moneyIn = rows.reduce((sum, e) => sum + Number(e.total_paid), 0);
    const moneyOut = rows.reduce((sum, e) => sum + Number(e.total_payback), 0);
    return [
      { label: "Exchanges", value: formatNumber(rows.length), icon: <ArrowLeftRight className="h-4 w-4" /> },
      { label: "Money in", value: formatMoney(moneyIn), hint: "Paid by customers", icon: <ArrowDownLeft className="h-4 w-4" /> },
      { label: "Money out", value: formatMoney(moneyOut), hint: "Paid back to customers", icon: <ArrowUpRight className="h-4 w-4" /> },
      { label: "Net", value: <NetMoney value={moneyIn - moneyOut} />, hint: moneyIn - moneyOut >= 0 ? "In minus out" : "More paid out than in" },
    ];
  }, [data]);

  const columns: AppTableColumn<Exchange>[] = [
    { key: "no", header: "Exchange", render: (e) => <span className="font-mono text-xs text-[var(--accent)]">{e.exchange_number}</span> },
    { key: "sale", header: "Sale", hideOnMobile: true, render: (e) => <span className="font-mono text-xs text-[var(--text-muted)]">{e.original_invoice || "—"}</span> },
    { key: "customer", header: "Customer", render: (e) => (isWalkIn(e.customer_name) ? <span className="text-[var(--text-muted)]">Walk-in</span> : e.customer_name) },
    { key: "date", header: "Date", render: (e) => formatDate(e.created_at) },
    {
      key: "items",
      header: "Swapped",
      hideOnMobile: true,
      render: (e) => {
        const first = e.items[0];
        if (!first) return "—";
        const more = e.items.length > 1 ? ` +${e.items.length - 1}` : "";
        return (
          <span className="text-xs text-[var(--text-muted)]">
            {first.old_product_name} → {first.new_product_name}
            {more}
          </span>
        );
      },
    },
    { key: "paid", header: "In", align: "right", hideOnMobile: true, render: (e) => <Money value={e.total_paid} tone="muted" /> },
    { key: "payback", header: "Out", align: "right", hideOnMobile: true, render: (e) => <Money value={e.total_payback} tone="muted" /> },
    { key: "net", header: "Net", align: "right", render: (e) => <NetMoney value={e.net_amount} /> },
  ];

  const newExchange = allowed("salesWrite") ? (
    <Link href="/exchange/new">
      <Button>
        <Plus className="h-4 w-4" /> New exchange
      </Button>
    </Link>
  ) : undefined;

  return (
    <ListPage
      title="Exchanges"
      description="Goods swapped against a sale, with the money that changed hands."
      actions={newExchange}
      stats={stats}
      search={list.search}
      onSearchChange={list.setSearch}
      searchPlaceholder="Exchange or invoice number, customer, product or serial"
      columns={columns}
      rows={list.pageRows}
      rowHref={(e) => `/exchange/${e.id}`}
      loading={isLoading}
      error={isError}
      onRetry={refetch}
      empty={{ title: "No exchanges yet", description: "Exchanges are made against a sale, from here or from the sale's page.", action: newExchange }}
      page={list.page}
      totalPages={list.totalPages}
      onPageChange={list.setPage}
      total={list.total}
    />
  );
}
