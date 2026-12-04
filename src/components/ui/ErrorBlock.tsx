"use client";

import { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "./Button";
import { cn } from "./cn";

export function ErrorBlock({
  title = "Something went wrong",
  description,
  onRetry,
  className,
  action,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center px-4",
        className,
      )}
    >
      <AlertCircle className="h-10 w-10 text-[var(--danger)]" />
      <h3 className="text-base font-semibold text-[var(--text)]">{title}</h3>
      {description ? (
        <p className="max-w-sm text-sm text-[var(--text-muted)]">{description}</p>
      ) : null}
      {action ??
        (onRetry ? (
          <Button size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null)}
    </div>
  );
}
