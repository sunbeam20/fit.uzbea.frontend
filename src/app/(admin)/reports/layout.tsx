import { Suspense, type ReactNode } from "react";
import { RequirePolicy } from "@/components/shell/guards";
import { SkeletonRows } from "@/components/ui";

/** Reports are for accountants, managers and admins (API policy reportsView). */
export default function ReportsLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePolicy policy="reportsView">
      <Suspense fallback={<SkeletonRows rows={8} />}>{children}</Suspense>
    </RequirePolicy>
  );
}
