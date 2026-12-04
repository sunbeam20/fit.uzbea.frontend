import type { Metadata } from "next";
import { SalesList } from "@/features/sales/SalesList";

export const metadata: Metadata = { title: "Sales" };

export default function SalesPage() {
  return <SalesList />;
}
