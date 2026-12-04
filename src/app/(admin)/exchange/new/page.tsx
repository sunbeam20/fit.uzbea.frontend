import type { Metadata } from "next";
import { ExchangeForm } from "@/features/exchanges/ExchangeForm";

export const metadata: Metadata = { title: "New exchange" };

export default async function NewExchangePage({ searchParams }: { searchParams: Promise<{ sale?: string }> }) {
  const { sale } = await searchParams;
  const saleId = Number(sale);
  return <ExchangeForm initialSaleId={Number.isInteger(saleId) && saleId > 0 ? saleId : undefined} />;
}
