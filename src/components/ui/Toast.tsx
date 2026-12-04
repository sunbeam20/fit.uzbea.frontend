"use client";

import { ReactNode } from "react";
import { cn } from "./cn";

type Tone = "info" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  info: "border-[var(--info)] bg-[var(--info-muted)] text-[var(--info)]",
  success:
    "border-[var(--success)] bg-[var(--success-muted)] text-[var(--success)]",
  warning:
    "border-[var(--warning)] bg-[var(--warning-muted)] text-[var(--warning)]",
  danger:
    "border-[var(--danger)] bg-[var(--danger-muted)] text-[var(--danger)]",
};

export function Toast({
  tone = "info",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "animate-fade rounded-[var(--radius)] border px-3 py-2 text-sm shadow-[var(--shadow-sm)]",
        tones[tone],
        className,
      )}
      role="status"
    >
      {children}
    </div>
  );
}
