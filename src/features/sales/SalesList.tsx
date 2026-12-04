"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { HandCoins, Plus, ReceiptText, Wallet } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, Money, Select, type AppTableColumn } from "@/components/ui";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import { saleDue, useSalesListQuery, type Sale } from "./api";

const STATUSES = ["All", "Completed", "Pending", "Cancelled"] as const;

export function SalesList() {
  const { data, isLoading, isError, refetch } = useSalesListQuery();
  const { allowed } = useSession();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("All");

  const filter = useCallback((s: Sale) => status === "All" || s.status.toLowerCase() === status.toLowerCase(), [status]);
  const searchText = useCallback(
    (s: Sale) =>
      [s.saleNo, s.Customers?.name, s.Customers?.phone, ...s.SalesItems.map((i) => i.Products?.name), ...s.SalesItems.flatMap((i) => i.salesItemSerials.map((x) => x.ProductSerials.serial))]
        .filter(Boolean)
        .join(" "),
    [],
  );
  const list = useListState(data, { searchText, filter });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const revenue = rows.reduce((sum, s) => sum + Number(s.totalAmount), 0);
    const collected = rows.reduce((sum, s) => sum + Number(s.totalPaid), 0);
    const dueRows = rows.filter((s) => s.status !== "Cancelled" && saleDue(s) > 0);
    return [
      { label: "Invoices", value: formatNumber(rows.length), icon: <ReceiptText className="h-4 w-4" /> },
      { label: "Revenue", value: formatMoney(revenue), icon: <Wallet className="h-4 w-4" /> },
      { label: "Collected", value: formatMoney(collected) },
      {
        label: "Due",
        value: <span className={dueRows.length ? "text-[var(--warning)]" : undefined}>{formatMoney(dueRows.reduce((sum, s) => sum + saleDue(s), 0))}</span>,
        hint: `${dueRows.length} unpaid or part-paid`,
        icon: <HandCoins className="h-4 w-4" />,
      },
    ];
  }, [data]);

  const columns: AppTableColumn<Sale>[] = [
    { key: "no", header: "Invoice", render: (s) => <span className="font-mono text-xs text-[var(--accent)]">{s.saleNo}</span> },
    { key: "customer", header: "Customer", render: (s) => s.Customers?.name ?? <span className="text-[var(--text-muted)]">Walk-in</span> },
    { key: "date", header: "Date", render: (s) => formatDate(s.createdAt) },
    { key: "items", header: "Items", align: "right", hideOnMobile: true, render: (s) => formatNumber(s.SalesItems.reduce((n, i) => n + i.quantity, 0)) },
    { key: "amount", header: "Amount", align: "right", render: (s) => <Money value={s.totalAmount} /> },
    {
      key: "due",
      header: "Due",
      align: "right",
      hideOnMobile: true,
      render: (s) => (saleDue(s) > 0 && s.status !== "Cancelled" ? <Money value={saleDue(s)} tone="warning" /> : <span className="text-[var(--text-subtle)]">—</span>),
    },
    { key: "status", header: "Status", render: (s) => <Badge tone={statusTone(s.status)}>{s.status}</Badge> },
  ];

  const newSale = allowed("salesWrite") ? (
    <Link href="/pos">
      <Button>
        <Plus className="h-4 w-4" /> New sale
      </Button>
    </Link>
  ) : undefined;

  return (
    <ListPage
      title="Sales"
      description="Invoices from the POS, with what's still due."
      actions={newSale}
      stats={stats}
      search={list.search}
      onSearchChange={list.setSearch}
      searchPlaceholder="Invoice, customer, phone, product or serial"
      filters={
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-40">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "All" ? "All statuses" : s}
            </option>
          ))}
        </Select>
      }
      columns={columns}
      rows={list.pageRows}
      rowHref={(s) => `/sale/${s.id}`}
      loading={isLoading}
      error={isError}
      onRetry={refetch}
      empty={{ title: "No sales yet", description: "Sales made in the POS show up here.", action: newSale }}
      page={list.page}
      totalPages={list.totalPages}
      onPageChange={list.setPage}
      total={list.total}
    />
  );
}
