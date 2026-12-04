import { api } from "@/state/api";

/** Shapes returned by the API's /expenses routes (backend modules/expenses/expenses.routes.ts). */

export type ExpenseCategory = { id: number; name: string };

export type Expense = {
  id: number;
  expenseNo: string;
  /** Category name for most rows (older rows hold the category here, with no category_id). */
  title: string;
  amount: number;
  date: string;
  /** Description, with " | Vendor: …" / " | Month: …" appended by the backend. */
  description: string | null;
  category_id: number | null;
  user_id: number;
  Users?: { id: number; name: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type ExpenseInput = {
  category_id?: number;
  amount: number;
  /** YYYY-MM-DD */
  date?: string;
  description?: string;
  vendor_name?: string;
};

/** Category label: the linked category, else the title (older rows). */
export function expenseCategory(e: Pick<Expense, "category_id" | "title">, categories: ExpenseCategory[] | undefined) {
  return (e.category_id ? categories?.find((c) => c.id === e.category_id)?.name : undefined) ?? e.title ?? "Other";
}

/** Splits the stored description back into notes, vendor and month. */
export function splitDescription(description: string | null | undefined) {
  const parts = (description ?? "").split(" | ").map((p) => p.trim()).filter(Boolean);
  const take = (prefix: string) => parts.find((p) => p.startsWith(prefix))?.slice(prefix.length).trim() || null;
  return {
    notes: parts.filter((p) => !p.startsWith("Vendor: ") && !p.startsWith("Month: ")).join("\n") || null,
    vendor: take("Vendor: "),
    month: take("Month: "),
  };
}

const expensesApi = api.injectEndpoints({
  endpoints: (build) => ({
    expensesList: build.query<Expense[], void>({
      query: () => "/expenses",
      providesTags: (rows) => [{ type: "Expense" as const, id: "LIST" }, ...(rows ?? []).map((e) => ({ type: "Expense" as const, id: e.id }))],
    }),
    expenseById: build.query<Expense, number>({
      query: (id) => `/expenses/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Expense", id }],
    }),
    expenseCategories: build.query<ExpenseCategory[], void>({
      query: () => "/expenses/categories",
      providesTags: [{ type: "Expense", id: "CATEGORIES" }],
    }),
    expenseCreate: build.mutation<Expense, ExpenseInput>({
      query: (body) => ({ url: "/expenses", method: "POST", body }),
      invalidatesTags: [{ type: "Expense", id: "LIST" }, "DashboardMetrics"],
    }),
  }),
});

export const { useExpensesListQuery, useExpenseByIdQuery, useExpenseCategoriesQuery, useExpenseCreateMutation } = expensesApi;
