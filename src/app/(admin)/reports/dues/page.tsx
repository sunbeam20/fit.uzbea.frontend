import type { Metadata } from "next";
import { DuesReport } from "@/features/reports/DuesReport";

export const metadata: Metadata = { title: "Dues report" };

export default function DuesReportPage() {
  return <DuesReport />;
}
