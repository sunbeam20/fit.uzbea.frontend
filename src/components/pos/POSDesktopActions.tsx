"use client";

import {
  ArrowLeftRight,
  CirclePlus,
  MoreHorizontal,
  Percent,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { Button, cn } from "@/components/ui";

export type POSDesktopActionsProps = {
  isDarkMode: boolean;
  cartEmpty: boolean;
  noCustomer: boolean;
  selectedProductForDiscount: number | null;
  creatingSale: boolean;
  onDiscount: () => void;
  onAddProduct: () => void;
  onRefund: () => void;
  onExchange: () => void;
  onService: () => void;
  onConfirmSell: () => void;
  onCashIn: () => void;
  onCashOut: () => void;
  onClearAll: () => void;
};

export default function POSDesktopActions({
  cartEmpty,
  noCustomer,
  selectedProductForDiscount,
  creatingSale,
  onDiscount,
  onAddProduct,
  onRefund,
  onExchange,
  onService,
  onConfirmSell,
  onCashIn,
  onCashOut,
  onClearAll,
}: POSDesktopActionsProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const clearDisabled = cartEmpty && noCustomer;

  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-2",
        "md:sticky md:bottom-0",
      )}
    >
      <Button
        type="button"
        variant="primary"
        size="lg"
        onClick={onConfirmSell}
        disabled={creatingSale}
        className="h-12 w-full text-base font-semibold"
      >
        {creatingSale ? "Processing…" : "Pay"}
      </Button>

      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <Button type="button" variant="secondary" size="sm" onClick={onDiscount} className="h-10">
          <Percent size={14} />
          {selectedProductForDiscount ? "Disc." : "Discount"}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onAddProduct} className="h-10">
          <CirclePlus size={14} />
          Product
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setMoreOpen((v) => !v)}
          className="h-10"
        >
          <MoreHorizontal size={14} />
          More
        </Button>
      </div>

      {moreOpen && (
        <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-[var(--border)] pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onRefund}>
            <RefreshCw size={14} />
            Refund
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onExchange}>
            <ArrowLeftRight size={14} />
            Exchange
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onService}>
            <Wrench size={14} />
            Service
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onCashIn}>
            <TrendingDown size={14} />
            Cash in
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onCashOut}>
            <TrendingUp size={14} />
            Cash out
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={onClearAll}
            disabled={clearDisabled}
          >
            <Trash2 size={14} />
            Clear
          </Button>
        </div>
      )}
    </div>
  );
}
