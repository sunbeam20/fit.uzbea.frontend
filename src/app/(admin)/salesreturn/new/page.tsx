import type { Metadata } from "next";
import { SalesReturnForm } from "@/features/sales-returns/SalesReturnForm";

export const metadata: Metadata = { title: "New sales return" };

export default async function NewSalesReturnPage({ searchParams }: { searchParams: Promise<{ sale?: string }> }) {
  const { sale } = await searchParams;
  const saleId = Number(sale);
  return <SalesReturnForm initialSaleId={Number.isInteger(saleId) && saleId > 0 ? saleId : undefined} />;
}
