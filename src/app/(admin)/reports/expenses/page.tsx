import type { Metadata } from "next";
import { ExpensesReport } from "@/features/reports/ExpensesReport";

export const metadata: Metadata = { title: "Expenses report" };

export default function ExpensesReportPage() {
  return <ExpensesReport />;
}
