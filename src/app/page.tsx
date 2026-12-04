"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { useSession } from "@/components/shell/useSession";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Button } from "@/components/ui";
import { brand } from "@/lib/brand";

/** "/" : landing page when signed out; signed-in users go to the dashboard (spec §2). */
export default function Home() {
  const { ready, isAuthenticated } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && isAuthenticated) router.replace("/dashboard");
  }, [ready, isAuthenticated, router]);

  if (!ready || isAuthenticated) return <div className="min-h-screen bg-[var(--bg)]" />;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)]">
      <header className="flex items-center justify-between px-6 py-4">
        <BrandMark size="sm" showWordmark />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="secondary" size="sm">
              Sign in
            </Button>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <BrandMark size="lg" />
        <h1 className="mt-6 max-w-xl text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">{brand.name}</h1>
        <p className="mt-3 max-w-md text-[var(--text-muted)]">{brand.tagline} for stock, sales and checkout.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg">
              Sign in <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/register">
            <Button size="lg" variant="secondary">
              Create account
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
