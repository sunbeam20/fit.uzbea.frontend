"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleDollarSign, Eye, Calendar, Tag } from "lucide-react";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import {
  ModulePage,
  PageHeader,
  StatTile,
  DataToolbar,
  AppTable,
  EmptyState,
  LoadingBlock,
  ErrorBlock,
  PaginationBar,
  Badge,
  Select,
} from "@/components/ui";
import { useGetExpensesQuery, Expense } from "@/state/api";

const ExpensesPage = () => {
  const router = useRouter();
  const { data: expenses = [], isLoading, isError, refetch } =
    useGetExpensesQuery();

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          expenses.map((expense) => expense.title || "Other").filter(Boolean),
        ),
      ),
    [expenses],
  );

  const filteredExpenses = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return expenses.filter((expense) => {
      const haystack = [
        expense.title,
        expense.description,
        expense.details,
        expense.expenseNo,
        expense.user?.name,
        expense.Users?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const matchesSearch = !term || haystack.includes(term);
      const matchesCategory =
        categoryFilter === "all" ||
        (expense.title || "Other") === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [expenses, searchTerm, categoryFilter]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentExpenses = filteredExpenses.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );
  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage) || 1;
  const totalAmount = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0,
  );

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading expenses…" />
      </ProviderWrapper>
    );
  }

  if (isError) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading expenses"
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Expenses"
          description="Cash-out and expense records"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            label="Total records"
            value={expenses.length}
            icon={<CircleDollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Categories"
            value={categories.length}
            icon={<Tag className="h-5 w-5" />}
          />
          <StatTile
            label="Total amount"
            value={`৳${totalAmount.toLocaleString()}`}
            icon={<Calendar className="h-5 w-5" />}
          />
        </div>

        <DataToolbar
          search={searchTerm}
          onSearchChange={(v) => {
            setSearchTerm(v);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search title, notes, expense no…"
          filters={
            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-44"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          }
        />

        <AppTable<Expense>
          rows={currentExpenses}
          getKey={(e) => e.id}
          onRowClick={(e) => router.push(`/expenses/${e.id}`)}
          empty={
            <EmptyState
              icon={<CircleDollarSign className="h-10 w-10" />}
              title="No expenses found"
              description="Try adjusting search or filters"
            />
          }
          columns={[
            {
              key: "desc",
              header: "Expense",
              render: (expense) => (
                <div>
                  <div className="font-medium text-[var(--text)]">
                    {expense.description ||
                      expense.details ||
                      expense.title ||
                      "Expense"}
                  </div>
                  {expense.expenseNo ? (
                    <div className="font-mono text-xs text-[var(--text-muted)]">
                      {expense.expenseNo}
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              key: "cat",
              header: "Category",
              render: (expense) => (
                <Badge>{expense.title || "Other"}</Badge>
              ),
            },
            {
              key: "amount",
              header: "Amount",
              render: (expense) => (
                <span className="tabular-nums text-[var(--danger)]">
                  ৳{Number(expense.amount || 0).toLocaleString()}
                </span>
              ),
            },
            {
              key: "date",
              header: "Date",
              render: (expense) =>
                expense.date
                  ? new Date(expense.date).toLocaleDateString()
                  : "—",
            },
            {
              key: "user",
              header: "Recorded by",
              hideOnMobile: true,
              render: (expense) =>
                expense.user?.name ||
                expense.Users?.name ||
                `User #${expense.user_id}`,
            },
            {
              key: "actions",
              header: "",
              hideOnMobile: true,
              render: (expense) => (
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    router.push(`/expenses/${expense.id}`);
                  }}
                  className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />

        <PaginationBar
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </ModulePage>
    </ProviderWrapper>
  );
};

export default ExpensesPage;
