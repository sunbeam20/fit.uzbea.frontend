"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { cn } from "./cn";

type Tone = "success" | "danger" | "info";
type ToastItem = { id: number; tone: Tone; message: string };

const ToastContext = createContext<((tone: Tone, message: string) => void) | null>(null);

const ICONS = { success: CheckCircle2, danger: CircleAlert, info: Info } as const;
const TONES: Record<Tone, string> = {
  success: "border-[var(--success)]/30 text-[var(--success)]",
  danger: "border-[var(--danger)]/30 text-[var(--danger)]",
  info: "border-[var(--border)] text-[var(--info)]",
};

/** App-wide toasts, bottom-right; each disappears after a few seconds. */
export function Toaster({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((all) => all.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (tone: Tone, message: string) => {
      const id = Date.now() + Math.random();
      setItems((all) => [...all.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), tone === "danger" ? 7000 : 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[11000] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 print:hidden">
        {items.map((t) => {
          const Icon = ICONS[t.tone];
          return (
            <div
              key={t.id}
              role={t.tone === "danger" ? "alert" : "status"}
              className={cn(
                "animate-fade pointer-events-auto flex items-start gap-2 rounded-[var(--radius-lg)] border bg-[var(--surface-elevated)] px-3 py-2.5 text-sm shadow-[var(--shadow-lg)]",
                TONES[t.tone],
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="flex-1 text-[var(--text)]">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-[var(--text-muted)] hover:text-[var(--text)]">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** toast.success("Saved"), toast.error("Couldn't save"), toast.info(…) */
export function useToast() {
  const push = useContext(ToastContext);
  return useMemo(() => {
    const send = (tone: Tone) => (message: string) => (push ? push(tone, message) : console.warn(message));
    return { success: send("success"), error: send("danger"), info: send("info") };
  }, [push]);
}
