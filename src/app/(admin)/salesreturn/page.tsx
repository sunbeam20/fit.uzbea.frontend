import type { Metadata } from "next";
import { SalesReturnsList } from "@/features/sales-returns/SalesReturnsList";

export const metadata: Metadata = { title: "Sales returns" };

export default function SalesReturnsPage() {
  return <SalesReturnsList />;
}
