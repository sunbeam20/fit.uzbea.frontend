"use client";

import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { BrandMark } from "@/components/brand/BrandMark";
import { Card } from "@/components/ui";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { expenseCategory, splitDescription, useExpenseByIdQuery, useExpenseCategoriesQuery } from "./api";

/** Read-only: the API has no update or delete for expenses. */
export function ExpenseDetail({ id }: { id: number }) {
  const { data: expense, isLoading, isError, error, refetch } = useExpenseByIdQuery(id);
  const { data: categories } = useExpenseCategoriesQuery();
  const notFound = isError && (error as { status?: number })?.status === 404;
  const parts = splitDescription(expense?.description);
  const category = expense ? expenseCategory(expense, categories) : "";

  return (
    <DetailPage
      backHref="/expenses"
      backLabel="Expenses"
      loading={isLoading}
      error={isError && !notFound}
      notFound={notFound}
      onRetry={refetch}
      title={expense?.expenseNo}
      subtitle={expense ? `${category} · ${formatDate(expense.date)}` : undefined}
      metrics={
        expense
          ? [
              { label: "Amount", value: formatMoney(expense.amount) },
              { label: "Category", value: category },
              { label: "Date", value: formatDate(expense.date) },
              { label: "Added by", value: expense.Users?.name ?? "—" },
            ]
          : undefined
      }
      aside={
        expense ? (
          <MetaCard
            title="Record"
            rows={[
              { label: "Number", value: <span className="font-mono">{expense.expenseNo}</span> },
              { label: "Added by", value: expense.Users?.name ?? "—" },
              { label: "Added on", value: formatDateTime(expense.createdAt) },
            ]}
          />
        ) : null
      }
    >
      {expense ? (
        <>
          <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
            <BrandMark size="sm" showWordmark />
            <p className="text-sm">
              Expense voucher <span className="font-mono">{expense.expenseNo}</span> · {formatDate(expense.date)}
            </p>
          </div>
          <Card title="Details" bodyClassName="p-0">
            <dl className="divide-y divide-[var(--border)]">
              {[
                { label: "Title", value: expense.title },
                { label: "Category", value: category },
                { label: "Vendor", value: parts.vendor },
                { label: "Month", value: parts.month },
                { label: "Description", value: parts.notes ? <span className="whitespace-pre-line">{parts.notes}</span> : null },
              ]
                .filter((row) => row.label !== "Month" || row.value)
                .map((row) => (
                  <div key={row.label} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 px-4 py-2.5 text-sm">
                    <dt className="text-[var(--text-muted)]">{row.label}</dt>
                    <dd className="min-w-0 break-words text-[var(--text)]">{row.value || "—"}</dd>
                  </div>
                ))}
            </dl>
          </Card>
          <div className="hidden grid-cols-2 gap-8 pt-10 text-sm print:grid">
            <p className="border-t border-[var(--border-strong)] pt-1 text-[var(--text-muted)]">Paid by</p>
            <p className="border-t border-[var(--border-strong)] pt-1 text-[var(--text-muted)]">Approved by</p>
          </div>
        </>
      ) : null}
    </DetailPage>
  );
}
