"use client";

import {
  ArrowLeftRight,
  HandCoins,
  PiggyBank,
  ReceiptText,
  Truck,
  Wallet,
  Warehouse,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ReportCard } from "@/components/patterns/Report";

export const REPORTS = [
  {
    slug: "sales",
    title: "Sales",
    description: "Invoices, takings, best sellers, customers and sellers.",
    icon: ReceiptText,
  },
  {
    slug: "profit",
    title: "Profit and loss",
    description:
      "Revenue, cost of goods, gross margin, expenses and net profit.",
    icon: PiggyBank,
  },
  {
    slug: "stock",
    title: "Stock",
    description: "What is on hand now, its value, and what is running low.",
    icon: Warehouse,
  },
  {
    slug: "dues",
    title: "Dues",
    description: "Money customers owe and money owed to suppliers, by age.",
    icon: HandCoins,
  },
  {
    slug: "purchases",
    title: "Purchases",
    description: "Buying by supplier and product, and what is still owed.",
    icon: Truck,
  },
  {
    slug: "returns",
    title: "Returns and exchanges",
    description: "Customer returns, returns to suppliers and swaps.",
    icon: ArrowLeftRight,
  },
  {
    slug: "service",
    title: "Service",
    description: "Repair tickets by status and technician, and charges.",
    icon: Wrench,
  },
  {
    slug: "expenses",
    title: "Expenses",
    description: "Spending by category and by day.",
    icon: Wallet,
  },
] as const;

export function ReportsIndex() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reports"
        description="Pick a report, choose the period, then print it or save it as a PDF."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {REPORTS.map((r) => (
          <ReportCard
            key={r.slug}
            href={`/reports/${r.slug}`}
            title={r.title}
            description={r.description}
            icon={<r.icon className="h-5 w-5" />}
          />
        ))}
      </div>
    </div>
  );
}
