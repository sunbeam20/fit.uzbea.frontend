"use client";

import { useCallback, useMemo, useState } from "react";
import { CalendarDays, Plus, ReceiptText, Wallet } from "lucide-react";
import { ListPage, useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, Money, Select, type AppTableColumn } from "@/components/ui";
import { dhakaDayKey, formatDate, formatMoney, formatNumber } from "@/lib/format";
import { ExpenseForm } from "./ExpenseForm";
import { expenseCategory, splitDescription, useExpenseCategoriesQuery, useExpensesListQuery, type Expense } from "./api";

export function ExpensesList() {
  const { data, isLoading, isError, refetch } = useExpensesListQuery();
  const { data: categories } = useExpenseCategoriesQuery();
  const { allowed } = useSession();
  const [category, setCategory] = useState("all");
  const [adding, setAdding] = useState(false);

  /** Active categories from the API, plus names only older rows still carry. */
  const categoryNames = useMemo(() => {
    const names = (categories ?? []).map((c) => c.name);
    for (const e of data ?? []) {
      const name = expenseCategory(e, categories);
      if (!names.includes(name)) names.push(name);
    }
    return names;
  }, [categories, data]);

  const filter = useCallback((e: Expense) => category === "all" || expenseCategory(e, categories) === category, [category, categories]);
  const searchText = useCallback((e: Expense) => [e.expenseNo, e.title, e.description, expenseCategory(e, categories)].filter(Boolean).join(" "), [categories]);
  const list = useListState(data, { searchText, filter });

  const stats = useMemo(() => {
    const rows = data ?? [];
    const month = dhakaDayKey(new Date()).slice(0, 7);
    const thisMonth = rows.filter((e) => dhakaDayKey(e.date).slice(0, 7) === month);
    return [
      { label: "Total spent", value: formatMoney(rows.reduce((sum, e) => sum + Number(e.amount), 0)), icon: <Wallet className="h-4 w-4" /> },
      {
        label: "This month",
        value: formatMoney(thisMonth.reduce((sum, e) => sum + Number(e.amount), 0)),
        hint: `${formatNumber(thisMonth.length)} entr${thisMonth.length === 1 ? "y" : "ies"}`,
        icon: <CalendarDays className="h-4 w-4" />,
      },
      { label: "Entries", value: formatNumber(rows.length), icon: <ReceiptText className="h-4 w-4" /> },
    ];
  }, [data]);

  const columns: AppTableColumn<Expense>[] = [
    { key: "no", header: "Expense", render: (e) => <span className="font-mono text-xs text-[var(--accent)]">{e.expenseNo}</span> },
    { key: "date", header: "Date", render: (e) => formatDate(e.date) },
    { key: "category", header: "Category", render: (e) => <Badge tone="neutral">{expenseCategory(e, categories)}</Badge> },
    {
      key: "description",
      header: "Description",
      hideOnMobile: true,
      render: (e) => {
        const { notes, vendor } = splitDescription(e.description);
        const text = [notes, vendor && `Vendor: ${vendor}`].filter(Boolean).join(" · ");
        return text ? <span className="line-clamp-1 text-[var(--text-muted)]">{text}</span> : <span className="text-[var(--text-subtle)]">—</span>;
      },
    },
    { key: "by", header: "Added by", hideOnMobile: true, render: (e) => e.Users?.name ?? "—" },
    { key: "amount", header: "Amount", align: "right", render: (e) => <Money value={e.amount} /> },
  ];

  const addExpense = allowed("expenseWrite") ? (
    <Button onClick={() => setAdding(true)}>
      <Plus className="h-4 w-4" /> Add expense
    </Button>
  ) : undefined;

  return (
    <>
      <ListPage
        title="Expenses"
        description="Money spent on running the shop, including POS cash-outs."
        actions={addExpense}
        stats={stats}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Number, title or description"
        filters={
          <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-44">
            <option value="all">All categories</option>
            {categoryNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        }
        columns={columns}
        rows={list.pageRows}
        rowHref={(e) => `/expenses/${e.id}`}
        loading={isLoading}
        error={isError}
        onRetry={refetch}
        empty={{
          title: category === "all" ? "No expenses yet" : `No ${category} expenses`,
          description: category === "all" ? "Expenses added here or as POS cash-outs show up here." : undefined,
          action: category === "all" ? addExpense : undefined,
        }}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        total={list.total}
      />
      {adding ? <ExpenseForm onClose={() => setAdding(false)} /> : null}
    </>
  );
}
