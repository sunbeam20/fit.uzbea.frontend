"use client";

import { useAppDispatch, useAppSelector } from "@/app/redux";
import { setIsSidebarCollapsed } from "@/state";
import {
  ArrowLeftRight,
  CircleDollarSign,
  LayoutIcon,
  ListChecks,
  LucideIcon,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Redo2,
  Settings,
  Store,
  TrendingUp,
  Undo2,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect } from "react";
import { cn } from "@/components/ui";
import { BrandMark } from "@/components/brand/BrandMark";
import { brand } from "@/lib/brand";

interface SidebarLinkProps {
  href: string;
  icon: LucideIcon;
  label: string;
  iconOnly: boolean;
  onNavigate?: () => void;
}

const SidebarLink = ({
  href,
  icon: Icon,
  label,
  iconOnly,
  onNavigate,
}: SidebarLinkProps) => {
  const pathname = usePathname();
  const isActive =
    pathname === href ||
    (href !== "/" && (pathname === href || pathname.startsWith(`${href}/`)));

  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={label}
      className={cn(
        "mx-2 flex items-center gap-3 rounded-[var(--radius)] py-2 text-sm font-medium transition-colors",
        iconOnly ? "justify-center px-2" : "justify-start px-3",
        isActive
          ? "bg-[var(--accent-muted)] text-[var(--accent)]"
          : "text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text)]",
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!iconOnly && <span className="truncate">{label}</span>}
    </Link>
  );
};

const primaryNav: Array<{ href: string; icon: LucideIcon; label: string }> = [
  { href: "/pos", icon: Store, label: "POS" },
  { href: "/", icon: LayoutIcon, label: "Dashboard" },
  { href: "/sale", icon: TrendingUp, label: "Sales" },
  { href: "/product", icon: Package, label: "Products" },
  { href: "/purchase", icon: PackagePlus, label: "Purchases" },
];

const secondaryNav: Array<{ href: string; icon: LucideIcon; label: string }> = [
  { href: "/salesreturn", icon: Undo2, label: "Sales return" },
  { href: "/purchasereturn", icon: Redo2, label: "Purchase return" },
  { href: "/exchange", icon: ArrowLeftRight, label: "Exchange" },
  { href: "/service", icon: ListChecks, label: "Service" },
  { href: "/expenses", icon: CircleDollarSign, label: "Expenses" },
];

type SidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

const Sidebar = ({ mobileOpen = false, onMobileClose }: SidebarProps) => {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed,
  );

  useEffect(() => {
    onMobileClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const NavBody = ({
    iconOnly,
    onNavigate,
    showClose,
  }: {
    iconOnly: boolean;
    onNavigate?: () => void;
    showClose?: boolean;
  }) => (
    <>
      <div
        className={cn(
          "flex h-12 shrink-0 items-center border-b border-[var(--border)] px-3",
          iconOnly ? "justify-center" : "justify-between gap-2",
        )}
      >
        {iconOnly ? (
          <BrandMark size="sm" />
        ) : (
          <Link
            href="/"
            onClick={onNavigate}
            className="flex min-w-0 items-center gap-2"
            title={brand.name}
          >
            <BrandMark size="sm" showWordmark />
          </Link>
        )}
        {showClose && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto py-2">
        {primaryNav.map((item) => (
          <SidebarLink
            key={item.href}
            {...item}
            iconOnly={iconOnly}
            onNavigate={onNavigate}
          />
        ))}
        {!iconOnly && (
          <p className="mx-4 mb-1 mt-3 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-subtle)]">
            More
          </p>
        )}
        {iconOnly && <div className="mx-3 my-2 border-t border-[var(--border)]" />}
        {secondaryNav.map((item) => (
          <SidebarLink
            key={item.href}
            {...item}
            iconOnly={iconOnly}
            onNavigate={onNavigate}
          />
        ))}
        <div className={iconOnly ? "mx-3 my-2 border-t border-[var(--border)]" : "mt-2"} />
        <SidebarLink
          href="/settings"
          icon={Settings}
          label="Settings"
          iconOnly={iconOnly}
          onNavigate={onNavigate}
        />
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile drawer <md */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden print:hidden">
          <div
            className="absolute inset-0 bg-slate-950/50 animate-fade"
            onClick={onMobileClose}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] flex-col border-r border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] animate-drawer">
            <NavBody
              iconOnly={false}
              onNavigate={onMobileClose}
              showClose
            />
          </aside>
        </div>
      )}

      {/* md–lg: condensed icon rail */}
      <aside className="fixed top-0 left-0 z-40 hidden h-screen w-14 flex-col border-r border-[var(--border)] bg-[var(--surface)] print:hidden md:flex lg:hidden">
        <NavBody iconOnly />
      </aside>

      {/* ≥lg: labeled sidebar, collapsible */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-40 hidden h-screen flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 ease-out print:hidden lg:flex",
          isSidebarCollapsed ? "w-14" : "w-60",
        )}
      >
        <NavBody iconOnly={isSidebarCollapsed} />
        <div className="border-t border-[var(--border)] p-2">
          <button
            type="button"
            onClick={() =>
              dispatch(setIsSidebarCollapsed(!isSidebarCollapsed))
            }
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] px-2 py-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-muted)] cursor-pointer"
            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
