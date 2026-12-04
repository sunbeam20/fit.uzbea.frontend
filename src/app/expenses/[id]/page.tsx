"use client";

import { useParams, useRouter } from "next/navigation";
import {
  CircleDollarSign,
  ArrowLeft,
  Calendar,
  Tag,
  User,
  FileText,
  Receipt,
  Printer,
} from "lucide-react";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import {
  ModulePage,
  PageHeader,
  LoadingBlock,
  ErrorBlock,
  Button,
  StatTile,
} from "@/components/ui";
import { useGetExpenseQuery } from "@/state/api";

const SingleExpensePage = () => {
  const params = useParams();
  const router = useRouter();
  const expenseId = Number(params.id);

  const {
    data: expense,
    isLoading,
    isError,
    refetch,
  } = useGetExpenseQuery(expenseId, { skip: !expenseId });

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading expense…" />
      </ProviderWrapper>
    );
  }

  if (isError || !expense) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Expense not found"
          description="The expense you're looking for doesn't exist or has been removed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/expenses")}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          }
        />
      </ProviderWrapper>
    );
  }

  const recordedBy =
    expense.user?.name || expense.Users?.name || `User #${expense.user_id}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title={expense.title || "Expense"}
          description={expense.expenseNo || `Expense #${expense.id}`}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/expenses")}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button size="sm" variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            label="Amount"
            value={`৳${Number(expense.amount || 0).toLocaleString()}`}
            icon={<CircleDollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Category"
            value={expense.title || "Other"}
            icon={<Tag className="h-5 w-5" />}
          />
          <StatTile
            label="Date"
            value={
              expense.date ? new Date(expense.date).toLocaleDateString() : "—"
            }
            icon={<Calendar className="h-5 w-5" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main: notes / details first */}
          <div className="space-y-6 lg:col-span-2">
            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                <FileText className="w-5 h-5" />
                Details
              </h2>
              <p className="whitespace-pre-wrap text-sm">
                {expense.description || expense.details || "No notes"}
              </p>
            </div>
          </div>

          {/* Side meta */}
          <div className="space-y-6">
            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <User className="w-5 h-5" />
                Recorded By
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Name</p>
                  <p className="font-semibold">{recordedBy}</p>
                </div>
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Receipt className="w-5 h-5" />
                Reference
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Expense #</span>
                  <span className="font-mono font-semibold">
                    {expense.expenseNo || expense.id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Category</span>
                  <span className="font-semibold">{expense.title || "Other"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Date</span>
                  <span className="font-semibold">
                    {expense.date
                      ? new Date(expense.date).toLocaleDateString()
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Amount</span>
                  <span className="font-semibold text-[var(--accent)]">
                    ৳{Number(expense.amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ModulePage>
    </ProviderWrapper>
  );
};

export default SingleExpensePage;
