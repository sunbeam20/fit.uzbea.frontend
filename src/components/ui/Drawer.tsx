"use client";

import { ReactNode, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "./cn";

export function Drawer({
  open,
  onClose,
  title,
  children,
  side = "right",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  side?: "left" | "right" | "bottom";
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const panel =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[85vh] rounded-t-[var(--radius-lg)] animate-sheet"
      : side === "left"
        ? "inset-y-0 left-0 w-[min(20rem,88vw)] animate-drawer"
        : "inset-y-0 right-0 w-[min(24rem,88vw)]";

  return (
    <div className="fixed inset-0 z-[10000]">
      <div
        className="absolute inset-0 bg-slate-950/50 animate-fade"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={cn(
          "absolute flex flex-col border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]",
          panel,
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
