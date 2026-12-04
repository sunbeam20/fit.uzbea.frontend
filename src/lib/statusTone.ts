import type { ComponentProps } from "react";
import { Badge } from "@/components/ui";

type Tone = NonNullable<ComponentProps<typeof Badge>["tone"]>;

/** Single map for sale/purchase/product/return status → Badge tone. */
export function statusTone(status: string | null | undefined): Tone {
  const s = (status || "").toLowerCase().replace(/\s+/g, "_");
  if (
    ["completed", "paid", "active", "received", "available", "success"].includes(
      s,
    )
  ) {
    return "success";
  }
  if (
    ["pending", "partial", "partially_paid", "in_progress", "processing"].includes(
      s,
    )
  ) {
    return "warning";
  }
  if (
    [
      "cancelled",
      "canceled",
      "failed",
      "rejected",
      "unavailable",
      "overdue",
      "discontinued",
    ].includes(s)
  ) {
    return "danger";
  }
  if (["draft", "open", "new"].includes(s)) return "info";
  return "neutral";
}

export function formatStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  return status.replace(/_/g, " ");
}
