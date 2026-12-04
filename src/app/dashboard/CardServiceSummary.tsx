"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import { ListChecks, CheckCircle, Clock, AlertCircle } from "lucide-react";
import React from "react";
import { Badge, EmptyState, LoadingBlock } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

const CardServiceSummary = () => {
  const { data: dashboardMetrics, isLoading } = useGetDashboardMetricsQuery();
  const serviceData = dashboardMetrics?.serviceSummary || [];

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return <CheckCircle className="h-3.5 w-3.5" />;
      case "in progress":
        return <Clock className="h-3.5 w-3.5" />;
      case "pending":
        return <AlertCircle className="h-3.5 w-3.5" />;
      default:
        return <AlertCircle className="h-3.5 w-3.5" />;
    }
  };

  if (isLoading) {
    return (
      <div className="ui-surface p-4">
        <LoadingBlock label="Loading services…" className="min-h-[10rem]" />
      </div>
    );
  }

  return (
    <div className="ui-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Recent Services
        </h3>
        <ListChecks className="h-4 w-4 text-[var(--text-subtle)]" />
      </div>

      {serviceData.length === 0 ? (
        <EmptyState
          title="No service records"
          description="Completed and open services will show here."
          className="border-0 bg-transparent py-8"
        />
      ) : (
        <div className="-mx-1">
          {serviceData.slice(0, 5).map((service, index) => (
            <div
              key={service.id || index}
              className="flex items-center justify-between border-b border-[var(--border)] px-1 py-3 last:border-b-0 transition-colors hover:bg-[var(--bg-muted)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-[var(--radius)] bg-[var(--accent-muted)] p-2">
                  <ListChecks className="h-4 w-4 text-[var(--accent)]" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[var(--text)]">
                    {service.serviceProductName || "Unknown Product"}
                  </div>
                  <div className="line-clamp-1 text-xs text-[var(--text-muted)]">
                    {service.serviceDescription || "No description"}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="text-sm font-bold tabular-nums text-[var(--text)]">
                  {service.serviceCost?.toLocaleString("en", {
                    minimumFractionDigits: 2,
                  }) || "0.00"}{" "}
                  ৳
                </div>
                <Badge tone={statusTone(service.serviceStatus)} className="gap-1">
                  {getStatusIcon(service.serviceStatus || "")}
                  {formatStatusLabel(service.serviceStatus) || "Unknown"}
                </Badge>
              </div>
            </div>
          ))}

          {serviceData.length > 5 && (
            <div className="cursor-pointer pt-3 text-center text-sm text-[var(--accent)] hover:opacity-80">
              View all {serviceData.length} services
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CardServiceSummary;
