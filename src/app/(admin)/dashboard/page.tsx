import { Suspense } from "react";
import { Dashboard } from "@/features/dashboard/Dashboard";
import { SkeletonRows } from "@/components/ui";

/** The period lives in ?from&to, which needs a Suspense boundary. */
export default function DashboardPage() {
  return (
    <Suspense fallback={<SkeletonRows rows={8} />}>
      <Dashboard />
    </Suspense>
  );
}
