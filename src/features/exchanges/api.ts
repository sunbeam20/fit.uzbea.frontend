import { api } from "@/state/api";

/** Shapes returned by /api/exchange (backend modules/returns, toExchangeDto). */

export type ExchangeLine = {
  id: number;
  old_product_id: number;
  old_product_name: string;
  new_product_id: number;
  new_product_name: string;
  quantity: number;
  /** Price of one replacement unit. */
  unit_price: number;
  note: string | null;
  /** Only filled when both sides are serialized (the backend links them in pairs). */
  old_serials: string[];
  new_serials: string[];
};

export type Exchange = {
  id: number;
  exchange_number: string;
  original_invoice: string;
  sales_id: number;
  customer_id: number | null;
  /** "N/A" for walk-in sales. */
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  date: string;
  /** Paid by the customer for the new goods. */
  total_paid: number;
  /** Paid back to the customer. */
  total_payback: number;
  /** total_paid − total_payback: positive is money in, negative money out. */
  net_amount: number;
  reason: string | null;
  items: ExchangeLine[];
  created_at: string;
  updated_at: string;
};

export type ExchangeCreate = {
  sales_id: number;
  totalPaid: number;
  totalPayback: number;
  note?: string | null;
  items: {
    old_product_id: number;
    new_product_id: number;
    quantity: number;
    unit_price: number;
    old_serials: string[];
    new_serials: string[];
  }[];
};

/** /product/search rows (Available serials included). */
export type ExchangeProduct = {
  id: number;
  name: string;
  productCode: string;
  specification?: string | null;
  quantity: number;
  retailPrice: number | null;
  useIndividualSerials: boolean;
  status: string;
};

export type ExchangeSerial = { id: number; serial: string; status: string; retailPrice: number | null; createdAt: string };

const exchangesApi = api.injectEndpoints({
  endpoints: (build) => ({
    exchangesList: build.query<Exchange[], void>({
      query: () => "/exchange",
      providesTags: (rows) => [{ type: "Exchange" as const, id: "LIST" }, ...(rows ?? []).map((e) => ({ type: "Exchange" as const, id: e.id }))],
    }),
    exchangeById: build.query<Exchange, number>({
      query: (id) => `/exchange/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Exchange", id }],
    }),
    exchangeCreate: build.mutation<Exchange, ExchangeCreate>({
      query: (body) => ({ url: "/exchange", method: "POST", body }),
      invalidatesTags: (_r, _e, body) => [
        { type: "Exchange", id: "LIST" },
        { type: "Sale", id: body.sales_id },
        { type: "Sale", id: "LIST" },
        "Product",
        "ProductExchanges",
        "DashboardMetrics",
      ],
    }),
    /** Note only from this UI (see ExchangeDetail). */
    exchangeUpdate: build.mutation<Exchange, { id: number; body: { note?: string | null } }>({
      query: ({ id, body }) => ({ url: `/exchange/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Exchange", id }, { type: "Exchange", id: "LIST" }],
    }),
    exchangeDelete: build.mutation<{ message: string }, { id: number; saleId: number }>({
      query: ({ id }) => ({ url: `/exchange/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { saleId }) => [
        { type: "Exchange", id: "LIST" },
        { type: "Sale", id: saleId },
        { type: "Sale", id: "LIST" },
        "Product",
        "ProductExchanges",
        "DashboardMetrics",
      ],
    }),

    exchangeProductSearch: build.query<ExchangeProduct[], string>({
      query: (query) => ({ url: "/product/search", params: { query } }),
      providesTags: ["Product"],
    }),
    exchangeProductSerials: build.query<ExchangeSerial[], number>({
      query: (productId) => ({ url: `/product/${productId}/serials`, params: { status: "Available" } }),
      providesTags: ["Product"],
    }),
  }),
});

export const {
  useExchangesListQuery,
  useExchangeByIdQuery,
  useExchangeCreateMutation,
  useExchangeUpdateMutation,
  useExchangeDeleteMutation,
  useExchangeProductSearchQuery,
  useExchangeProductSerialsQuery,
} = exchangesApi;
