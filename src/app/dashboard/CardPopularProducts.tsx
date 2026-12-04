"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import { ShoppingBag } from "lucide-react";
import React from "react";
import Rating from "../(components)/Rating";
import { Badge, EmptyState, LoadingBlock } from "@/components/ui";

const CardPopularProducts = () => {
  const { data: dashboardMetrics, isLoading } = useGetDashboardMetricsQuery();

  const popularProducts = React.useMemo(() => {
    const products = dashboardMetrics?.popularProducts || [];
    return [...products]
      .sort((a, b) => (b.quantity || 0) - (a.quantity || 0))
      .slice(0, 5);
  }, [dashboardMetrics?.popularProducts]);

  return (
    <div className="ui-surface p-4">
      {isLoading ? (
        <LoadingBlock label="Loading products…" className="min-h-[10rem]" />
      ) : (
        <>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              Popular Products
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Top selling products
            </p>
          </div>

          {popularProducts.length === 0 ? (
            <EmptyState
              title="No product data"
              description="Top sellers will appear once sales are recorded."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="-mx-1">
              {popularProducts.map((product, index) => (
                <div
                  key={product.id || index}
                  className="flex items-center justify-between gap-3 px-1 py-3 transition-colors hover:bg-[var(--bg-muted)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent-muted)] text-sm font-bold text-[var(--accent)]">
                      {index + 1}
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="truncate text-sm font-medium text-[var(--text)]">
                        {product.name || "Unnamed Product"}
                      </div>
                      <div className="flex items-center gap-2">
                        <Rating
                          rating={Math.min(
                            Math.round((product.quantity || 0) / 20),
                            5,
                          )}
                        />
                        <span className="text-xs text-[var(--text-muted)]">
                          {Math.round((product.quantity || 0) / 20)}/5
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="text-sm font-bold tabular-nums text-[var(--accent)]">
                      {(product.retailPrice || 0).toLocaleString("en", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ৳
                    </div>
                    <Badge tone="success" className="gap-1">
                      <ShoppingBag className="h-3 w-3" />
                      {product.quantity || 0} Sold
                    </Badge>
                  </div>
                </div>
              ))}

              {dashboardMetrics?.popularProducts &&
                dashboardMetrics.popularProducts.length > 5 && (
                  <div className="cursor-pointer border-t border-[var(--border)] pt-3 text-center text-sm text-[var(--accent)] hover:opacity-80">
                    View all {dashboardMetrics.popularProducts.length} products
                  </div>
                )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CardPopularProducts;
