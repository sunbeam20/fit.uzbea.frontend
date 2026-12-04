import { PurchaseReturnDetail } from "@/features/purchase-returns/PurchaseReturnDetail";

export default async function PurchaseReturnDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PurchaseReturnDetail id={Number(id)} />;
}
