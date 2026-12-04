import { ServiceDetail } from "@/features/services/ServiceDetail";

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceDetail id={Number(id)} />;
}
