"use client";

import type { ReactNode } from "react";
import { BarChart3, PackageCheck, ReceiptText } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { brand } from "@/lib/brand";
import { ThemeToggle } from "./ThemeToggle";

const POINTS = [
  { icon: ReceiptText, text: "Fast checkout with serial-number tracking" },
  { icon: PackageCheck, text: "Stock that stays right through returns and exchanges" },
  { icon: BarChart3, text: "Sales, dues and purchases at a glance" },
];

/** Sign-in / sign-up layout: brand panel (large screens) and the form. */
export function AuthScreen({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-[var(--bg)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between bg-[var(--sidebar-bg)] p-10 text-[var(--sidebar-fg)] lg:flex">
        <BrandMark size="md" showWordmark inverted />
        <div className="max-w-sm">
          <h2 className="text-2xl font-semibold leading-snug text-white">{brand.tagline}, in one place.</h2>
          <ul className="mt-6 flex flex-col gap-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--sidebar-active)] text-white">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-[var(--sidebar-muted)]">Amounts in BDT (৳) · Asia/Dhaka time</p>
      </aside>

      <main className="relative flex items-center justify-center p-6">
        <ThemeToggle className="absolute right-4 top-4" />
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <BrandMark size="md" showWordmark />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">{title}</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-6 text-sm text-[var(--text-muted)]">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}

/** Pull a user-facing message out of an RTK Query error. */
export function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: string; error?: string } }).data;
    if (data?.message) return data.message;
    if (typeof data?.error === "string") return data.error;
  }
  if (err && typeof err === "object" && "status" in err && (err as { status: unknown }).status === "FETCH_ERROR") {
    return "Can't reach the server. Check your connection and try again.";
  }
  return fallback;
}
