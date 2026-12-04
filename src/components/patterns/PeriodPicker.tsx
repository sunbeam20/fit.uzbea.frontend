"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { Input, Select } from "@/components/ui";
import { dhakaDayKey } from "@/lib/format";

/** A reporting period as whole Asia/Dhaka days (inclusive), like the API. */
export type PeriodValue = { from: string; to: string };

const DAY = 86_400_000;
const shift = (day: string, days: number) =>
  dhakaDayKey(new Date(Date.parse(`${day}T12:00:00+06:00`) + days * DAY));

export const PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "year", label: "This year" },
] as const;
export type PresetKey = (typeof PRESETS)[number]["key"];

export function presetRange(key: PresetKey): PeriodValue {
  const today = dhakaDayKey(new Date());
  const [y, m] = today.split("-");
  switch (key) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      return { from: shift(today, -1), to: shift(today, -1) };
    case "7d":
      return { from: shift(today, -6), to: today };
    case "30d":
      return { from: shift(today, -29), to: today };
    case "month":
      return { from: `${y}-${m}-01`, to: today };
    case "lastMonth": {
      const firstThis = `${y}-${m}-01`;
      const lastPrev = shift(firstThis, -1);
      return { from: `${lastPrev.slice(0, 7)}-01`, to: lastPrev };
    }
    case "year":
      return { from: `${y}-01-01`, to: today };
  }
}

const valid = (s: string | null): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Period kept in the URL (?from=&to=) so reports can be shared, bookmarked and printed as shown. */
export function usePeriodParam(fallback: PresetKey = "30d") {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const from = params.get("from");
  const to = params.get("to");

  const period = useMemo<PeriodValue>(() => {
    if (valid(from) && valid(to) && from <= to) return { from, to };
    return presetRange(fallback);
  }, [from, to, fallback]);

  const setPeriod = useCallback(
    (next: PeriodValue) => {
      const q = new URLSearchParams(params.toString());
      q.set("from", next.from);
      q.set("to", next.to);
      router.replace(`${pathname}?${q.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return { period, setPeriod };
}

/** Preset menu plus custom from / to dates. */
export function PeriodPicker({
  value,
  onChange,
}: {
  value: PeriodValue;
  onChange: (p: PeriodValue) => void;
}) {
  const current = PRESETS.find((p) => {
    const r = presetRange(p.key);
    return r.from === value.from && r.to === value.to;
  });
  return (
    <div
      className="flex flex-wrap items-center gap-2 print:hidden"
      role="group"
      aria-label="Period"
    >
      <div className="w-36">
        <Select
          aria-label="Period"
          value={current?.key ?? "custom"}
          onChange={(e) =>
            e.target.value !== "custom" &&
            onChange(presetRange(e.target.value as PresetKey))
          }
        >
          {PRESETS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
          <option value="custom">Custom range</option>
        </Select>
      </div>
      <div className="w-36">
        <Input
          type="date"
          aria-label="From"
          value={value.from}
          max={value.to}
          onChange={(e) =>
            valid(e.target.value) &&
            onChange({
              from: e.target.value,
              to: e.target.value > value.to ? e.target.value : value.to,
            })
          }
        />
      </div>
      <span className="text-sm text-[var(--text-muted)]">to</span>
      <div className="w-36">
        <Input
          type="date"
          aria-label="To"
          value={value.to}
          min={value.from}
          onChange={(e) =>
            valid(e.target.value) &&
            onChange({
              from: e.target.value < value.from ? e.target.value : value.from,
              to: e.target.value,
            })
          }
        />
      </div>
    </div>
  );
}
