"use client";

import { useState, type ReactNode } from "react";
import { useAppSelector } from "@/app/redux";
import { cn } from "@/components/ui";
import { AppSidebar } from "./AppSidebar";
import { RequireAuth } from "./guards";
import { Topbar } from "./Topbar";

/** Admin pages: sidebar + top bar around the page (spec §2 "Admin pages"). */
export function AdminShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useAppSelector((state) => state.global.isSidebarCollapsed);

  return (
    <RequireAuth>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <AppSidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 print:pl-0",
            collapsed ? "md:pl-[var(--sidebar-w-collapsed)]" : "md:pl-[var(--sidebar-w)]",
          )}
        >
          <Topbar onMenuClick={() => setMobileOpen(true)} />
          <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>
    </RequireAuth>
  );
}
