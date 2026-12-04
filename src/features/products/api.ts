import { api } from "@/state/api";

/** Shapes returned by the API's /product routes (backend modules/products). */

export const PRODUCT_STATUSES = ["Active", "Unavailable", "Discontinued"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const SERIAL_STATUSES = ["Available", "Sold", "Returned", "Unavailable", "InService", "Exchanged"] as const;
export type SerialStatus = (typeof SERIAL_STATUSES)[number];

export type ProductType = "New" | "PreOwned";
export type Warranty = "Yes" | "No";

export type CategoryOption = { id: number; name: string };
export type SupplierOption = { id: number; suppId: string; name: string; phone: string; email: string | null; address: string | null };
export type UserSummary = { id: number; name: string; email: string; userId: string };

export type ProductSerial = {
  id: number;
  serial: string;
  product_id: number;
  status: SerialStatus;
  warranty: Warranty;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  productType: ProductType;
  supplier_id: number | null;
  createdAt: string;
  updatedAt: string;
  supplier: SupplierOption | null;
};

/** GET /product/:productId/serials adds who bought it, when it was sold. */
export type SerialWithSale = ProductSerial & {
  saleInfo: { saleId: number; saleNo: string; customerName?: string | null; saleDate: string; soldPrice?: number | null } | null;
};

export type Product = {
  id: number;
  productCode: string;
  name: string;
  specification: string | null;
  description: string | null;
  quantity: number;
  retailPrice: number | null;
  useIndividualSerials: boolean;
  status: ProductStatus;
  category_id: number;
  created_by: number | null;
  updated_by: number | null;
  createdAt: string;
  updatedAt: string;
  Categories: CategoryOption | null;
  productSerials: ProductSerial[];
  creator?: UserSummary | null;
  updater?: UserSummary | null;
};

/** One serial in a create / update body (backend serialInput). */
export type SerialInput = {
  serial: string;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  productType: ProductType;
  warranty: Warranty;
  supplier_id: number | null;
};

/** Backend productCreate / productUpdate. */
export type ProductInput = {
  name: string;
  category_id: number;
  specification?: string | null;
  description?: string | null;
  useIndividualSerials: boolean;
  quantity?: number;
  retailPrice?: number;
  serials?: SerialInput[];
};

export type ReconcileResult = {
  message: string;
  checked: number;
  fixed: number;
  changes: { id: number; name: string; before: number; after: number }[];
};

/** History rows (backend products.history.ts); serialized lines come one row per serial. */
type HistoryBase = { id: number; date: string; invoiceNumber?: string | null; documentId?: number | null; status: string; quantity: number; total: number };
export type SaleHistoryRow = HistoryBase & { customer?: string | null; price: number; serial?: string | null };
export type PurchaseHistoryRow = HistoryBase & { supplier?: string | null; price: number; serial?: string | null };
export type SalesReturnHistoryRow = SaleHistoryRow;
export type ExchangeHistoryRow = HistoryBase & {
  customer?: string | null;
  price?: number;
  serial?: string | null;
  isOldProduct: boolean;
  oldProductName?: string | null;
  newProductName?: string | null;
};

/** Spec §6.2 / list tiles: under 10 units counts as low stock. */
export const LOW_STOCK = 10;

export const availableSerials = (p: Pick<Product, "productSerials">) => p.productSerials.filter((s) => s.status === "Available");

/** Min / max retail price of a serialized product's Available serials, or null when none are in stock. */
export function serialPriceRange(p: Pick<Product, "productSerials">): { min: number; max: number } | null {
  const prices = availableSerials(p).map((s) => Number(s.retailPrice));
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export const serialStatusLabel = (s: string) => (s === "InService" ? "In service" : s);
export const productTypeLabel = (t: string) => (t === "PreOwned" ? "Pre-owned" : t);

const productsApi = api.injectEndpoints({
  endpoints: (build) => ({
    productsList: build.query<Product[], void>({
      query: () => "/product",
      providesTags: (rows) => [{ type: "Product" as const, id: "LIST" }, ...(rows ?? []).map((p) => ({ type: "Product" as const, id: p.id }))],
    }),
    productById: build.query<Product, number>({
      query: (id) => `/product/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Product", id }],
    }),
    productSerials: build.query<SerialWithSale[], number>({
      query: (id) => `/product/${id}/serials`,
      providesTags: (_r, _e, id) => [{ type: "Product", id }],
    }),
    productCreate: build.mutation<Product, ProductInput>({
      query: (body) => ({ url: "/product", method: "POST", body }),
      invalidatesTags: [{ type: "Product", id: "LIST" }, "DashboardMetrics"],
    }),
    productUpdate: build.mutation<Product, { id: number; body: ProductInput }>({
      query: ({ id, body }) => ({ url: `/product/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Product", id }, { type: "Product", id: "LIST" }, "DashboardMetrics"],
    }),
    productDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/product/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Product", id }, { type: "Product", id: "LIST" }, "DashboardMetrics"],
    }),
    productStatusUpdate: build.mutation<Product, { id: number; status: ProductStatus }>({
      query: ({ id, status }) => ({ url: `/product/${id}`, method: "PUT", body: { status } }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Product", id }, { type: "Product", id: "LIST" }, "DashboardMetrics"],
    }),
    productReconcile: build.mutation<ReconcileResult, void>({
      query: () => ({ url: "/product/reconcile", method: "POST" }),
      invalidatesTags: ["Product", "DashboardMetrics"],
    }),
    productSerialStatus: build.mutation<ProductSerial, { serialId: number; productId: number; status: SerialStatus }>({
      query: ({ serialId, status }) => ({ url: `/product/serials/${serialId}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: (_r, _e, { productId }) => [{ type: "Product", id: productId }, { type: "Product", id: "LIST" }, "DashboardMetrics"],
    }),

    productSalesHistory: build.query<SaleHistoryRow[], number>({
      query: (id) => `/product/${id}/sales`,
      providesTags: (_r, _e, id) => [{ type: "ProductSales", id }, { type: "Product", id }],
    }),
    productPurchaseHistory: build.query<PurchaseHistoryRow[], number>({
      query: (id) => `/product/${id}/purchases`,
      providesTags: (_r, _e, id) => [{ type: "ProductPurchases", id }, { type: "Product", id }],
    }),
    productSalesReturnHistory: build.query<SalesReturnHistoryRow[], number>({
      query: (id) => `/product/${id}/sales-returns`,
      providesTags: (_r, _e, id) => [{ type: "ProductSalesReturns", id }, { type: "Product", id }],
    }),
    productExchangeHistory: build.query<ExchangeHistoryRow[], number>({
      query: (id) => `/product/${id}/exchanges`,
      providesTags: (_r, _e, id) => [{ type: "ProductExchanges", id }, { type: "Product", id }],
    }),

    // Pickers: read-only here; categories are managed in Settings, suppliers in their module.
    productCategoryOptions: build.query<CategoryOption[], void>({
      query: () => "/categories",
      providesTags: ["Category"],
    }),
    productSupplierOptions: build.query<SupplierOption[], void>({
      query: () => "/supplier",
      providesTags: ["Supplier", { type: "Supplier", id: "LIST" }],
    }),
  }),
});

export const {
  useProductsListQuery,
  useProductByIdQuery,
  useProductSerialsQuery,
  useProductCreateMutation,
  useProductUpdateMutation,
  useProductDeleteMutation,
  useProductStatusUpdateMutation,
  useProductReconcileMutation,
  useProductSerialStatusMutation,
  useProductSalesHistoryQuery,
  useProductPurchaseHistoryQuery,
  useProductSalesReturnHistoryQuery,
  useProductExchangeHistoryQuery,
  useProductCategoryOptionsQuery,
  useProductSupplierOptionsQuery,
} = productsApi;
