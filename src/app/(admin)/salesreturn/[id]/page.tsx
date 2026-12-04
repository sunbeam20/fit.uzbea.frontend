import { SalesReturnDetail } from "@/features/sales-returns/SalesReturnDetail";

export default async function SalesReturnDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SalesReturnDetail id={Number(id)} />;
}
