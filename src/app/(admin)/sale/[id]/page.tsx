import { SaleDetail } from "@/features/sales/SaleDetail";

export default async function SaleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const [{ id }, { print }] = await Promise.all([params, searchParams]);
  // ?print=1 (from the POS receipt button) opens the print dialog once loaded.
  return <SaleDetail id={Number(id)} autoPrint={print === "1"} />;
}
