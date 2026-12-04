"use client";

import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, Plus, Wallet, Wrench } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, Money, Select, type AppTableColumn } from "@/components/ui";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { ServiceForm } from "./ServiceForm";
import { serviceTone } from "./serviceTone";
import { isCompletedStatus, useServicesListQuery, type ServiceTicket } from "./api";

const FILTERS = [
  { value: "all", label: "All tickets" },
  { value: "open", label: "Open" },
  { value: "completed", label: "Completed" },
] as const;
type FilterValue = (typeof FILTERS)[number]["value"];

export function ServicesList() {
  const { data, isLoading, isError, refetch } = useServicesListQuery();
  const { allowed } = useSession();
  const [show, setShow] = useState<FilterValue>("all");
  const [creating, setCreating] = useState(false);

  const filter = useCallback(
    (s: ServiceTicket) => show === "all" || (show === "completed" ? isCompletedStatus(s.service_status) : !isCompletedStatus(s.service_status)),
    [show],
  );
  const searchText = useCallback(
    (s: ServiceTicket) =>
      [s.service_number, s.service_product_name, s.customer_id ? s.customer_name : "", s.customer_phone, ...s.serials.map((x) => x.serial)].filter(Boolean).join(" "),
    [],
  );
  const list = useListState(data, { searchText, filter });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const completed = rows.filter((s) => isCompletedStatus(s.service_status));
    const inService = rows.reduce((n, s) => n + s.serials.filter((x) => x.status === "InService").length, 0);
    return [
      { label: "Open tickets", value: formatNumber(rows.length - completed.length), icon: <Wrench className="h-4 w-4" /> },
      { label: "Units in service", value: formatNumber(inService), hint: "Serials held on open tickets" },
      { label: "Completed", value: formatNumber(completed.length), icon: <CheckCircle2 className="h-4 w-4" /> },
      {
        label: "Total charged",
        value: formatMoney(rows.reduce((sum, s) => sum + Number(s.service_cost), 0)),
        hint: `Across ${formatNumber(rows.length)} ticket${rows.length === 1 ? "" : "s"}`,
        icon: <Wallet className="h-4 w-4" />,
      },
    ];
  }, [data]);

  const columns: AppTableColumn<ServiceTicket>[] = [
    { key: "no", header: "Ticket", render: (s) => <span className="font-mono text-xs text-[var(--accent)]">{s.service_number}</span> },
    {
      key: "product",
      header: "Product / service",
      render: (s) => (
        <div className="min-w-0">
          <p className="truncate text-[var(--text)]">{s.service_product_name}</p>
          {s.serials.length ? <p className="truncate font-mono text-xs text-[var(--text-muted)]">{s.serials.map((x) => x.serial).join(", ")}</p> : null}
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      hideOnMobile: true,
      render: (s) => (s.customer_id ? s.customer_name : <span className="text-[var(--text-muted)]">Walk-in</span>),
    },
    {
      key: "tech",
      header: "Technician",
      hideOnMobile: true,
      render: (s) => (s.technician_id ? s.assigned_technician : <span className="text-[var(--text-muted)]">Unassigned</span>),
    },
    { key: "date", header: "Received", hideOnMobile: true, render: (s) => formatDate(s.created_at) },
    { key: "cost", header: "Cost", align: "right", render: (s) => <Money value={s.service_cost} /> },
    { key: "status", header: "Status", render: (s) => <Badge tone={serviceTone(s.service_status)}>{s.service_status}</Badge> },
  ];

  const newTicket = allowed("serviceWrite") ? (
    <Button onClick={() => setCreating(true)}>
      <Plus className="h-4 w-4" /> New ticket
    </Button>
  ) : undefined;

  return (
    <>
      <ListPage
        title="Service"
        description="Repair tickets, and the units held in for them."
        actions={newTicket}
        stats={stats}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Ticket number, product, serial or customer"
        filters={
          <Select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value as FilterValue)} className="w-40">
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        }
        columns={columns}
        rows={list.pageRows}
        rowHref={(s) => `/service/${s.id}`}
        loading={isLoading}
        error={isError}
        onRetry={refetch}
        empty={{
          title: show === "all" ? "No service tickets yet" : `No ${show} tickets`,
          description: show === "all" ? "Tickets for repairs and other service work show up here." : undefined,
          action: show === "all" ? newTicket : undefined,
        }}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        total={list.total}
      />
      {creating ? <ServiceForm onClose={() => setCreating(false)} /> : null}
    </>
  );
}
