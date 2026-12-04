"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sun,
  Menu,
  Moon,
  Settings,
  LogOut,
  HelpCircle,
  Store,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import { setIsDarkMode } from "@/state";
import { logout } from "@/state/authSlice";
import { useLogoutMutation } from "@/state/api";
import { cn } from "@/components/ui";
import { BrandMark } from "@/components/brand/BrandMark";

type NavbarProps = {
  onMenuClick?: () => void;
};

const Navbar = ({ onMenuClick }: NavbarProps) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [logoutApi] = useLogoutMutation();

  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);
  const { user, isLoading } = useAppSelector((state) => state.auth);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      /* clear local session anyway */
    } finally {
      dispatch(logout());
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
      }
      router.push("/login");
      router.refresh();
      setIsProfileModalOpen(false);
    }
  };

  const getUserInitials = () => {
    if (user?.name) {
      return user.name.split(" ")[0].toUpperCase()[0];
    }
    return "U";
  };

  if (isLoading && !user) {
    return (
      <header className="sticky top-0 z-30 flex h-12 items-center border-b border-[var(--border)] bg-[var(--surface)]/90 px-3 backdrop-blur print:hidden">
        <div className="h-6 w-40 animate-pulse rounded bg-[var(--bg-muted)]" />
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-3 backdrop-blur print:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded p-2 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] md:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {/* Brand only on mobile; desktop sidebar owns the mark */}
        <Link href="/" className="min-w-0 md:hidden">
          <BrandMark size="sm" showWordmark />
        </Link>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => dispatch(setIsDarkMode(!isDarkMode))}
          className="rounded p-2 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] cursor-pointer"
          aria-label="Toggle theme"
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <Link
          href="/pos"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-muted)] px-2.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
          title="Open POS"
        >
          <Store className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">POS</span>
        </Link>

        {user && (
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileModalOpen((v) => !v)}
              className={cn(
                "flex items-center gap-2 rounded-[var(--radius)] py-1 pl-1 pr-2 transition-colors cursor-pointer",
                "hover:bg-[var(--bg-muted)]",
                isProfileModalOpen && "bg-[var(--bg-muted)]",
              )}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--accent-fg)]">
                {getUserInitials()}
              </div>
              <span className="hidden max-w-[8rem] truncate text-sm font-medium text-[var(--text)] md:inline">
                {user.name || "User"}
              </span>
            </button>

            {isProfileModalOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-64 animate-fade rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-2 shadow-[var(--shadow)]">
                <div className="border-b border-[var(--border)] px-3 py-2 mb-1">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {user.email}
                  </p>
                  <p className="text-xs text-[var(--accent)] capitalize">
                    {user.Roles?.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    router.push("/settings");
                    setIsProfileModalOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    router.push("/help");
                    setIsProfileModalOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <HelpCircle className="h-4 w-4" />
                  Help
                </button>
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--danger-muted)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
