"use client";

import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Card } from "@/components/ui";
import { API_BASE_URL } from "@/lib/config";
import { formatDate, formatDateTime, formatMoney, TIME_ZONE } from "@/lib/format";

// A fixed sample so server and browser render the same text.
const SAMPLE_DATE = "2026-12-04T12:13:00Z";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-[var(--text-muted)]">{label}</dt>
      <dd className="min-w-0 break-words text-[var(--text)]">
        {children}
        {hint ? <p className="mt-0.5 text-xs text-[var(--text-muted)]">{hint}</p> : null}
      </dd>
    </div>
  );
}

export function SystemTab() {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title="Appearance" description="Saved in this browser only." bodyClassName="p-0">
        <dl>
          <Row label="Theme" hint="Switches between system, light and dark. System follows your device setting.">
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <span className="text-[var(--text-muted)]">Select to switch</span>
            </div>
          </Row>
        </dl>
      </Card>

      <Card title="Shop defaults" description="Fixed for every user; they can't be changed here." bodyClassName="p-0">
        <dl className="divide-y divide-[var(--border)]">
          <Row label="Currency" hint={`Whole taka, Bangladeshi grouping: ${formatMoney(184500)}`}>
            Bangladeshi taka (BDT, ৳)
          </Row>
          <Row label="Time zone" hint={`Dates read like ${formatDate(SAMPLE_DATE)} or ${formatDateTime(SAMPLE_DATE)}`}>
            {TIME_ZONE}
          </Row>
          <Row label="API server">
            <span className="font-mono text-xs">{API_BASE_URL}</span>
          </Row>
        </dl>
      </Card>
    </div>
  );
}
