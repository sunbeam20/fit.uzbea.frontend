"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/app/(components)/Navbar";
import Sidebar from "@/app/(components)/Sidebar";
import { useAppDispatch, useAppSelector } from "../redux";
import AuthGuard from "../(components)/AuthGuard";
import { useSelector } from "react-redux";
import { RootState } from "@/app/redux";
import { usePathname } from "next/navigation";
import { setIsPOSPanelOpen } from "@/state";
import { cn } from "@/components/ui";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed,
  );
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isPosRoute = pathname === "/pos" || pathname.startsWith("/pos/");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    document.documentElement.classList.toggle("light", !isDarkMode);
  }, [isDarkMode]);

  // Ensure legacy overlay flag stays closed
  useEffect(() => {
    dispatch(setIsPOSPanelOpen(false));
  }, [pathname, dispatch]);

  const publicRoutes = ["/login", "/register"];
  const isPublicRoute = publicRoutes.includes(pathname);

  if (isPublicRoute || !isAuthenticated) {
    return <>{children}</>;
  }

  // Full-page POS: shell-less
  if (isPosRoute) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg)] text-[var(--text)] transition-colors">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <main
        className={cn(
          "flex min-h-screen w-full flex-col transition-[padding] duration-200 print:pl-0",
          "md:pl-14",
          isSidebarCollapsed ? "lg:pl-14" : "lg:pl-60",
        )}
      >
        <Navbar onMenuClick={() => setMobileNavOpen(true)} />
        <div className="flex-1 p-4 sm:p-6 print:p-0">{children}</div>
      </main>
    </div>
  );
};

const DashboardWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <AuthGuard>
      <DashboardLayout>{children}</DashboardLayout>
    </AuthGuard>
  );
};

export default DashboardWrapper;
