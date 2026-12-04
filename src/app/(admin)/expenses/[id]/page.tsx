import { ExpenseDetail } from "@/features/expenses/ExpenseDetail";

export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExpenseDetail id={Number(id)} />;
}
