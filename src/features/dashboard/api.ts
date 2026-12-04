import { api } from "@/state/api";

/** GET /api/dashboard?from&to (backend modules/dashboard): whole Asia/Dhaka days, compared with the period just before. */
export type DashboardMetrics = {
  popularProducts: { id: number; name: string; quantity: number; productCode: string }[];
  saleSummary: { id: number; saleNo: string; totalAmount: number; totalPaid: number; status: string; createdAt: string }[];
  purchaseSummary: { id: number; purchaseNo: string; totalAmount: number; totalPaid: number; createdAt: string }[];
  exchangeSummary: { id: number; exchangeNo: string; totalPaid: number; totalPayback: number; createdAt: string }[];
  serviceSummary: { id: number; serviceNo: string; serviceProductName: string; serviceStatus: string; serviceCost: number; createdAt: string }[];
  totals: {
    salesAmount: number;
    salesPaid: number;
    salesCount: number;
    purchasesAmount: number;
    purchasesCount: number;
    exchangesPaid: number;
    exchangesPayback: number;
    exchangesCount: number;
    servicesAmount: number;
    servicesCount: number;
  };
  period: { from: string; to: string; days: number; previous: { from: string; to: string } };
  kpis: {
    sales: Kpi;
    invoices: Kpi;
    averageInvoice: Kpi;
    collected: Kpi;
    /** Profit figures are null for roles without the reportsView policy. */
    grossProfit: Kpi | null;
    grossMargin: Kpi | null;
    expenses: Kpi | null;
    netProfit: Kpi | null;
  };
  trend: { day: string; sales: number; profit?: number }[];
  invoicesByDay: { day: string; value: number }[];
  topProducts: { productId: number; name: string; units: number; revenue: number }[];
  lowStock: { threshold: number; products: { id: number; name: string; productCode: string; quantity: number }[] };
  dues: { receivable: DueTotals; payable: DueTotals };
  paymentMix: { method: string; amount: number }[];
  profitBasis: string;
  unknownCostUnits: number;
  canSeeProfit: boolean;
};

export type Kpi = { value: number; previous: number; change: number | null };
type DueTotals = { total: number; overdue: number; count: number };

const dashboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    dashboardMetrics: build.query<DashboardMetrics, { from: string; to: string }>({
      query: (params) => ({ url: "/dashboard", params }),
      providesTags: ["DashboardMetrics"],
    }),
  }),
});

export const { useDashboardMetricsQuery } = dashboardApi;
