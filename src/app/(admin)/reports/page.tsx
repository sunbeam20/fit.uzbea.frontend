import type { Metadata } from "next";
import { ReportsIndex } from "@/features/reports/ReportsIndex";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <ReportsIndex />;
}
