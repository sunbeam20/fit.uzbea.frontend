"use client";

import { RequireAuth } from "@/components/shell/guards";

/** POS: full page, no sidebar (spec §2); sellers only. */
export default function PosLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth policy="salesWrite">
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">{children}</div>
    </RequireAuth>
  );
}
