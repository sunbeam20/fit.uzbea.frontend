import { ExchangeDetail } from "@/features/exchanges/ExchangeDetail";

export default async function ExchangeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExchangeDetail id={Number(id)} />;
}
