import { api } from "@/state/api";

/** Shapes returned by the API's /sale routes (backend modules/sales). */

export type PartyRef = { id: number; name: string; email?: string | null; phone?: string | null; address?: string | null };
export type UserRef = { id: number; name: string; email?: string };

export type SaleLine = {
  id: number;
  quantity: number;
  unitPrice: number;
  discount: number | null;
  product_id: number;
  Products: { id: number; name: string; specification?: string | null; useIndividualSerials: boolean; productCode?: string } | null;
  salesItemSerials: { id: number; soldPrice: number; ProductSerials: { id: number; serial: string; status: string; warranty?: string; retailPrice: number } }[];
};

export type SaleStatus = "Completed" | "Pending" | "Cancelled";

export type Sale = {
  id: number;
  saleNo: string;
  totalAmount: number;
  totalPaid: number;
  totaldiscount: number | null;
  dueDate: string | null;
  status: SaleStatus | string;
  paymentMethod: string | null;
  note: string | null;
  customer_id: number | null;
  user_id: number;
  createdAt: string;
  updatedAt: string;
  Customers: PartyRef | null;
  Users: UserRef | null;
  SalesItems: SaleLine[];
};

export type SaleUpdate = {
  totalPaid?: number;
  dueDate?: string | null;
  paymentMethod?: string;
  note?: string | null;
  paymentAppend?: string;
  status?: string;
};

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "mobile_banking", label: "Mobile banking" },
] as const;

export function paymentMethodLabel(value: string | null | undefined) {
  return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? (value ? value.replace(/_/g, " ") : "—");
}

export const saleDue = (s: Pick<Sale, "totalAmount" | "totalPaid">) => Math.max(0, Number(s.totalAmount) - Number(s.totalPaid));

const salesApi = api.injectEndpoints({
  endpoints: (build) => ({
    salesList: build.query<Sale[], void>({
      query: () => "/sale",
      providesTags: (rows) => [{ type: "Sale" as const, id: "LIST" }, ...(rows ?? []).map((s) => ({ type: "Sale" as const, id: s.id }))],
    }),
    saleById: build.query<Sale, number>({
      query: (id) => `/sale/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Sale", id }],
    }),
    saleUpdate: build.mutation<Sale, { id: number; body: SaleUpdate }>({
      query: ({ id, body }) => ({ url: `/sale/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Sale", id }, { type: "Sale", id: "LIST" }, "DashboardMetrics"],
    }),
    saleDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/sale/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Sale", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
  }),
});

export const { useSalesListQuery, useSaleByIdQuery, useSaleUpdateMutation, useSaleDeleteMutation } = salesApi;
