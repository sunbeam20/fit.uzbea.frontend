import { api } from "@/state/api";

/**
 * GET /api/reports/* (backend modules/reports). Periods are whole Asia/Dhaka
 * days, `from` / `to` inclusive. Reports share the DashboardMetrics tag, so
 * every write that refreshes the dashboard refreshes them too.
 */

export type PeriodArgs = { from: string; to: string };
type ReportPeriod = { period: { from: string; to: string } };
export type DayValue = { day: string; value: number };

export type SalesReport = ReportPeriod & {
  totals: {
    invoices: number;
    cancelled: number;
    units: number;
    gross: number;
    discounts: number;
    net: number;
    collected: number;
    due: number;
    averageInvoice: number;
  };
  byDay: DayValue[];
  byProduct: {
    productId: number;
    name: string;
    units: number;
    revenue: number;
  }[];
  byCustomer: {
    customerId: number | null;
    name: string;
    invoices: number;
    amount: number;
  }[];
  byPaymentMethod: {
    method: string;
    name: string;
    invoices: number;
    collected: number;
  }[];
  bySeller: {
    userId: number | null;
    name: string;
    invoices: number;
    amount: number;
  }[];
  rows: {
    id: number;
    saleNo: string;
    date: string;
    customer: string;
    seller: string;
    units: number;
    total: number;
    paid: number;
    due: number;
    paymentMethod: string | null;
    status: string;
  }[];
};

export type PurchasesReport = ReportPeriod & {
  totals: {
    purchases: number;
    units: number;
    amount: number;
    paid: number;
    owed: number;
    refundedByReturns: number;
  };
  byDay: DayValue[];
  bySupplier: {
    supplierId: number | null;
    name: string;
    purchases: number;
    amount: number;
  }[];
  byProduct: {
    productId: number;
    name: string;
    units: number;
    amount: number;
  }[];
  rows: {
    id: number;
    purchaseNo: string;
    date: string;
    supplier: string;
    units: number;
    total: number;
    paid: number;
    owed: number;
    dueDate: string | null;
  }[];
};

export type StockReport = {
  asOf: string;
  lowStockThreshold: number;
  totals: {
    products: number;
    units: number;
    costValue: number;
    retailValue: number;
    lowStock: number;
    outOfStock: number;
    unknownCost: number;
  };
  serialStatus: Record<string, number>;
  byCategory: {
    category: string;
    units: number;
    costValue: number;
    retailValue: number;
  }[];
  rows: {
    id: number;
    productCode: string;
    name: string;
    category: string;
    type: string;
    status: string;
    quantity: number;
    costValue: number;
    retailValue: number;
    costKnown: boolean;
    low: boolean;
  }[];
};

export type ProfitReport = ReportPeriod & {
  basis: string;
  salesCount: number;
  grossSales: number;
  discounts: number;
  netSales: number;
  exchangeReplacements: number;
  revenue: number;
  costOfGoods: number;
  grossProfit: number;
  grossMargin: number | null;
  serviceIncome: number;
  expenses: number;
  netProfit: number;
  unknownCostUnits: number;
  expensesByCategory: { category: string; amount: number }[];
  byDay: {
    day: string;
    netSales: number;
    revenue: number;
    cost: number;
    gross: number;
  }[];
};

export type DuesSide = {
  total: number;
  overdue: number;
  count: number;
  byBucket: { bucket: string; amount: number; count: number }[];
  byParty: {
    name: string;
    phone: string | null;
    count: number;
    amount: number;
    overdue: number;
  }[];
  rows: {
    id: number;
    number: string;
    party: { id: number | null; name: string; phone: string | null };
    date: string;
    dueDate: string | null;
    amount: number;
    bucket: string;
    daysOverdue: number;
  }[];
};
export type DuesReport = {
  asOf: string;
  receivable: DuesSide;
  payable: DuesSide;
};

type ReturnRow = {
  id: number;
  number: string;
  date: string;
  against: string;
  party: string;
  units: number;
  goods: number;
  money: number;
  reason: string | null;
};
export type ReturnsReport = ReportPeriod & {
  totals: {
    salesReturns: number;
    salesReturnGoods: number;
    refundedToCustomers: number;
    purchaseReturns: number;
    purchaseReturnGoods: number;
    refundedBySuppliers: number;
    exchanges: number;
    exchangeMoneyIn: number;
    exchangeMoneyOut: number;
  };
  mostReturned: {
    productId: number;
    name: string;
    units: number;
    value: number;
  }[];
  salesReturns: ReturnRow[];
  purchaseReturns: ReturnRow[];
  exchanges: {
    id: number;
    number: string;
    date: string;
    against: string;
    party: string;
    swapped: number;
    moneyIn: number;
    moneyOut: number;
  }[];
};

export type ServiceReport = ReportPeriod & {
  totals: {
    tickets: number;
    completed: number;
    open: number;
    charged: number;
    chargedCompleted: number;
  };
  byDay: DayValue[];
  byStatus: { status: string; tickets: number; amount: number }[];
  byTechnician: { name: string; tickets: number; amount: number }[];
  rows: {
    id: number;
    number: string;
    date: string;
    item: string;
    customer: string;
    technician: string;
    status: string;
    cost: number;
  }[];
};

export type ExpensesReport = ReportPeriod & {
  totals: { entries: number; amount: number };
  byDay: DayValue[];
  byCategory: { category: string; entries: number; amount: number }[];
  rows: {
    id: number;
    number: string;
    date: string;
    category: string;
    title: string;
    description: string | null;
    by: string;
    amount: number;
  }[];
};

/** Drops empty filters so the URL only carries what is set. */
const clean = (args: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(args).filter(
      ([, v]) => v !== undefined && v !== null && v !== "",
    ),
  );
const TAGS = ["DashboardMetrics" as const];

const reportsApi = api.injectEndpoints({
  endpoints: (build) => ({
    salesReport: build.query<
      SalesReport,
      PeriodArgs & { status?: string; paymentMethod?: string }
    >({
      query: (args) => ({ url: "/reports/sales", params: clean(args) }),
      providesTags: TAGS,
    }),
    purchasesReport: build.query<
      PurchasesReport,
      PeriodArgs & { supplierId?: number }
    >({
      query: (args) => ({ url: "/reports/purchases", params: clean(args) }),
      providesTags: TAGS,
    }),
    stockReport: build.query<
      StockReport,
      { categoryId?: number; lowStock?: number; includeInactive?: boolean }
    >({
      query: (args) => ({ url: "/reports/stock", params: clean(args) }),
      providesTags: TAGS,
    }),
    profitReport: build.query<ProfitReport, PeriodArgs>({
      query: (args) => ({ url: "/reports/profit", params: args }),
      providesTags: TAGS,
    }),
    duesReport: build.query<DuesReport, void>({
      query: () => "/reports/dues",
      providesTags: TAGS,
    }),
    returnsReport: build.query<ReturnsReport, PeriodArgs>({
      query: (args) => ({ url: "/reports/returns", params: args }),
      providesTags: TAGS,
    }),
    serviceReport: build.query<ServiceReport, PeriodArgs>({
      query: (args) => ({ url: "/reports/service", params: args }),
      providesTags: TAGS,
    }),
    expensesReport: build.query<
      ExpensesReport,
      PeriodArgs & { categoryId?: number }
    >({
      query: (args) => ({ url: "/reports/expenses", params: clean(args) }),
      providesTags: TAGS,
    }),
  }),
});

export const {
  useSalesReportQuery,
  usePurchasesReportQuery,
  useStockReportQuery,
  useProfitReportQuery,
  useDuesReportQuery,
  useReturnsReportQuery,
  useServiceReportQuery,
  useExpensesReportQuery,
} = reportsApi;
