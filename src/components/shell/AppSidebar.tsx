"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import { BrandMark } from "@/components/brand/BrandMark";
import { cn } from "@/components/ui";
import { NAV_GROUPS, isActive } from "@/lib/nav";
import { setIsSidebarCollapsed } from "@/state";
import { useSession } from "./useSession";

/**
 * Ink sidebar. Desktop: fixed, collapsible to icons (remembered).
 * Mobile: a drawer opened from the top bar.
 */
export function AppSidebar({ mobileOpen, onMobileClose }: { mobileOpen: boolean; onMobileClose: () => void }) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.global.isSidebarCollapsed);
  const { allowed } = useSession();

  // Close the drawer after navigating.
  useEffect(() => {
    onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const nav = (compact: boolean) => (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3">
      {NAV_GROUPS.map((group, gi) => {
        const items = group.items.filter((item) => allowed(item.policy));
        if (items.length === 0) return null;
        return (
          <div key={gi} className="flex flex-col gap-0.5">
            {group.label && !compact ? (
              <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-[var(--sidebar-muted)]">
                {group.label}
              </p>
            ) : null}
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={compact ? label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-3 rounded-[var(--radius)] px-3 text-sm transition-colors",
                    compact && "justify-center px-0",
                    active
                      ? "bg-[var(--sidebar-active)] font-medium text-[var(--sidebar-fg-strong)]"
                      : "text-[var(--sidebar-fg)] hover:bg-[var(--sidebar-hover)] hover:text-[var(--sidebar-fg-strong)]",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {compact ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] transition-[width] duration-200 md:flex print:hidden",
          collapsed ? "w-[var(--sidebar-w-collapsed)]" : "w-[var(--sidebar-w)]",
        )}
      >
        <div className={cn("flex h-[var(--navbar-h)] items-center border-b border-[var(--sidebar-border)] px-4", collapsed && "justify-center px-0")}>
          <Link href="/dashboard" aria-label="StockOps home">
            <BrandMark size="sm" showWordmark={!collapsed} inverted />
          </Link>
        </div>
        {nav(collapsed)}
        <button
          type="button"
          onClick={() => dispatch(setIsSidebarCollapsed(!collapsed))}
          className="flex h-10 items-center justify-center gap-2 border-t border-[var(--sidebar-border)] text-xs text-[var(--sidebar-muted)] transition-colors hover:text-[var(--sidebar-fg-strong)]"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Collapse</>}
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="animate-fade absolute inset-0 bg-black/40" onClick={onMobileClose} />
          <aside className="animate-drawer absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-[var(--sidebar-bg)] shadow-[var(--shadow-lg)]">
            <div className="flex h-[var(--navbar-h)] items-center justify-between border-b border-[var(--sidebar-border)] px-4">
              <BrandMark size="sm" showWordmark inverted />
              <button type="button" onClick={onMobileClose} aria-label="Close menu" className="text-[var(--sidebar-fg)] hover:text-[var(--sidebar-fg-strong)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav(false)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
