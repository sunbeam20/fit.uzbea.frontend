/**
 * Money and dates, formatted the same way everywhere.
 * Currency is BDT (৳) with Bangladeshi digit grouping (1,84,500); amounts are
 * whole taka. Dates use the shop's time zone, Asia/Dhaka (spec §1).
 */

export const TIME_ZONE = "Asia/Dhaka";

const taka = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ৳ 1,84,500 — null / undefined / NaN show as ৳ 0. */
export function formatMoney(value: number | string | null | undefined): string {
  const n = Number(value);
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return `${safe < 0 ? "−" : ""}৳ ${taka.format(Math.abs(safe))}`;
}

/** 1,84,500 without the currency sign (for inputs, charts). */
export function formatNumber(value: number | string | null | undefined): string {
  const n = Number(value);
  return taka.format(Number.isFinite(n) ? n : 0);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const shortDayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 4 Dec 2026 */
export function formatDate(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  return d ? dateFmt.format(d) : "—";
}

/** 4 Dec 2026, 18:13 */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  return d ? dateTimeFmt.format(d) : "—";
}

/** 4 Dec (chart axes) */
export function formatShortDay(value: string | number | Date | null | undefined): string {
  const d = toDate(value);
  return d ? shortDayFmt.format(d) : "";
}

/** YYYY-MM-DD in Dhaka time, for grouping by day and date inputs. */
export function dhakaDayKey(value: string | number | Date): string {
  const d = toDate(value) ?? new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);
}
