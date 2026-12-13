"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import type { Policy } from "@/lib/access";
import { useSession } from "./useSession";

/** Where to go after sign-in: only same-site paths are accepted. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-[var(--bg)]" aria-busy="true" aria-label="Loading">
      <div className="hidden w-[var(--sidebar-w)] bg-[var(--sidebar-bg)] md:block" />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <Skeleton className="h-7 w-48" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

function NoAccess() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <ShieldAlert className="h-8 w-8 text-[var(--warning)]" />
      <h1 className="text-lg font-semibold text-[var(--text)]">You don&apos;t have access to this page</h1>
      <p className="max-w-sm text-sm text-[var(--text-muted)]">Your role can&apos;t use this part of StockOps. Ask an admin if you need it.</p>
      <Link href="/dashboard">
        <Button variant="secondary">Back to dashboard</Button>
      </Link>
    </div>
  );
}

/** Signed-in users only (optionally with a policy); others go to /login?next=… */
export function RequireAuth({ children, policy }: { children: ReactNode; policy?: Policy }) {
  const { ready, isAuthenticated, allowed } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !isAuthenticated) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [ready, isAuthenticated, pathname, router]);

  if (!ready || !isAuthenticated) return <ShellSkeleton />;
  if (!allowed(policy)) return <NoAccess />;
  return <>{children}</>;
}

/** Inside the admin shell: show the page only to roles with the policy. */
export function RequirePolicy({ policy, children }: { policy: Policy; children: ReactNode }) {
  const { allowed } = useSession();
  return allowed(policy) ? <>{children}</> : <NoAccess />;
}

/** Login / register: signed-in users are sent on to where they were going. */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { ready, isAuthenticated } = useSession();
  const router = useRouter();
  const next = useSearchParams().get("next");

  useEffect(() => {
    if (ready && isAuthenticated) router.replace(safeNext(next));
  }, [ready, isAuthenticated, next, router]);

  if (ready && isAuthenticated) return null;
  return <>{children}</>;
}
