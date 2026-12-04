"use client";

import { Search, ShoppingCart } from "lucide-react";

/** Products + Cart only; customer lives under the cart tab. */
export type POSMobileTab = "products" | "cart";

export type POSMobileNavProps = {
  isDarkMode: boolean;
  activeTab: POSMobileTab;
  cartCount: number;
  onChangeTab: (tab: POSMobileTab) => void;
};

export default function POSMobileNav({
  activeTab,
  cartCount,
  onChangeTab,
}: POSMobileNavProps) {
  const tabClass = (tab: POSMobileTab) =>
    `flex flex-1 flex-col items-center justify-center py-2 min-h-12 ${
      activeTab === tab
        ? "text-[var(--accent)]"
        : "text-[var(--text-muted)]"
    }`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="flex h-14 items-center justify-around">
        <button
          type="button"
          onClick={() => onChangeTab("products")}
          className={tabClass("products")}
        >
          <Search size={20} />
          <span className="mt-0.5 text-xs">Products</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab("cart")}
          className={`${tabClass("cart")} relative`}
        >
          <div className="relative">
            <ShoppingCart size={20} />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-xs text-[var(--accent-fg)]">
                {cartCount}
              </span>
            )}
          </div>
          <span className="mt-0.5 text-xs">Cart</span>
        </button>
      </div>
    </div>
  );
}
