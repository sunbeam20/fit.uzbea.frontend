import { api } from "@/state/api";
import type { Sale } from "@/features/sales/api";

/** Shapes returned by /api/salesreturn (backend modules/returns, toSalesReturnDto). */

export type SalesReturnLine = {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  /** Value of one returned unit. */
  price: number;
  serials: string[];
};

export type SalesReturn = {
  id: number;
  return_number: string;
  original_invoice: string;
  sales_id: number;
  customer_id: number | null;
  /** "N/A" for walk-in sales. */
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  date: string;
  /** Money paid back to the customer (total_payback). */
  total_amount: number;
  reason: string | null;
  items: SalesReturnLine[];
  created_at: string;
  updated_at: string;
};

export type SalesReturnCreate = {
  sales_id: number;
  total_payback: number;
  note?: string | null;
  items: { product_id: number; quantity: number; unitPrice: number; serials: string[] }[];
};

/** Value of the goods taken back (qty × unit price). */
export const returnGoodsValue = (r: Pick<SalesReturn, "items">) => r.items.reduce((sum, i) => sum + i.quantity * Number(i.price), 0);

/** The backend stores "N/A" when the sale had no customer. */
export const isWalkIn = (name: string | null | undefined) => !name || name === "N/A";

const salesReturnsApi = api.injectEndpoints({
  endpoints: (build) => ({
    salesReturnsList: build.query<SalesReturn[], void>({
      query: () => "/salesreturn",
      providesTags: (rows) => [{ type: "SalesReturn" as const, id: "LIST" }, ...(rows ?? []).map((r) => ({ type: "SalesReturn" as const, id: r.id }))],
    }),
    salesReturnById: build.query<SalesReturn, number>({
      query: (id) => `/salesreturn/${id}`,
      providesTags: (_r, _e, id) => [{ type: "SalesReturn", id }],
    }),
    salesReturnCreate: build.mutation<SalesReturn, SalesReturnCreate>({
      query: (body) => ({ url: "/salesreturn", method: "POST", body }),
      invalidatesTags: (_r, _e, body) => [
        { type: "SalesReturn", id: "LIST" },
        { type: "Sale", id: body.sales_id },
        { type: "Sale", id: "LIST" },
        "Product",
        "ProductSalesReturns",
        "DashboardMetrics",
      ],
    }),
    /** Note only from this UI (see SalesReturnDetail). */
    salesReturnUpdate: build.mutation<SalesReturn, { id: number; body: { note?: string | null } }>({
      query: ({ id, body }) => ({ url: `/salesreturn/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "SalesReturn", id }, { type: "SalesReturn", id: "LIST" }],
    }),
    salesReturnDelete: build.mutation<{ message: string }, { id: number; saleId: number }>({
      query: ({ id }) => ({ url: `/salesreturn/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { saleId }) => [
        { type: "SalesReturn", id: "LIST" },
        { type: "Sale", id: saleId },
        { type: "Sale", id: "LIST" },
        "Product",
        "ProductSalesReturns",
        "DashboardMetrics",
      ],
    }),

    /** Sale lookups shared by the return and exchange forms. */
    returnsSaleSearch: build.query<Sale[], string>({
      query: (query) => ({ url: "/sale/search", params: { query } }),
      providesTags: [{ type: "Sale", id: "LIST" }],
    }),
    returnsSaleById: build.query<Sale, number>({
      query: (id) => `/sale/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Sale", id }],
    }),
  }),
});

export const {
  useSalesReturnsListQuery,
  useSalesReturnByIdQuery,
  useSalesReturnCreateMutation,
  useSalesReturnUpdateMutation,
  useSalesReturnDeleteMutation,
  useReturnsSaleSearchQuery,
  useReturnsSaleByIdQuery,
} = salesReturnsApi;
