"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, Menu, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui";
import { titleForPath } from "@/lib/nav";
import { ThemeToggle } from "./ThemeToggle";
import { useSession } from "./useSession";

function initials(name?: string | null) {
  return (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Page title, POS shortcut, theme toggle and the user menu. */
export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const { user, role, allowed, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-20 flex h-[var(--navbar-h)] items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-[var(--surface)]/75 sm:px-6 print:hidden">
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>
      <p className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-muted)]">{titleForPath(pathname)}</p>

      {allowed("salesWrite") ? (
        <Link href="/pos" className="hidden sm:block">
          <Button size="sm">
            <Store className="h-4 w-4" /> Open POS
          </Button>
        </Link>
      ) : null}
      <ThemeToggle />

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex items-center gap-2 rounded-[var(--radius)] p-1 pr-2 text-left transition-colors hover:bg-[var(--bg-muted)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-muted)] text-xs font-semibold text-[var(--accent)]">
            {initials(user?.name)}
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="max-w-[10rem] truncate text-sm font-medium text-[var(--text)]">{user?.name ?? ""}</span>
            <span className="max-w-[10rem] truncate text-[11px] text-[var(--text-muted)]">{role ?? ""}</span>
          </span>
        </button>
        {open ? (
          <div
            role="menu"
            className="animate-fade absolute right-0 mt-1 w-56 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] py-1 shadow-[var(--shadow-lg)]"
          >
            <div className="border-b border-[var(--border)] px-3 py-2">
              <p className="truncate text-sm font-medium text-[var(--text)]">{user?.name}</p>
              <p className="truncate text-xs text-[var(--text-muted)]">{user?.email}</p>
            </div>
            <Link role="menuitem" href="/settings" className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--bg-muted)]">
              <UserRound className="h-4 w-4" /> Profile and settings
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--bg-muted)]"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
