"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/redux";

interface AuthGuardProps {
  children: React.ReactNode;
}

const PUBLIC_ROUTES = ["/login", "/register"];

const AuthGuard = ({ children }: AuthGuardProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, initialized } = useSelector(
    (state: RootState) => state.auth,
  );
  const [ready, setReady] = useState(false);

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    // Wait until AuthInitializer finished its first pass
    if (!initialized || isLoading) {
      setReady(false);
      return;
    }

    if (!isAuthenticated && !isPublicRoute) {
      router.replace("/login");
      setReady(false);
      return;
    }

    if (isAuthenticated && isPublicRoute) {
      router.replace("/");
      setReady(false);
      return;
    }

    setReady(true);
  }, [
    initialized,
    isLoading,
    isAuthenticated,
    isPublicRoute,
    pathname,
    router,
  ]);

  if (!initialized || isLoading || !ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]" />
          <p className="mt-4 text-[var(--text-muted)]">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !isPublicRoute) {
    return null;
  }

  return <>{children}</>;
};

export default AuthGuard;
