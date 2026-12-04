"use client";

import Dashboard from "@/app/dashboard/page";
import { useSelector } from "react-redux";
import { RootState } from "@/app/redux";
import Link from "next/link";
import ProviderWrapper from "./(components)/ProviderWrapper";
import { BrandMark } from "@/components/brand/BrandMark";
import { brand } from "@/lib/brand";
import { Button } from "@/components/ui";

export default function Home() {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  if (isAuthenticated) {
    return (
      <ProviderWrapper>
        <Dashboard />
      </ProviderWrapper>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 18% 12%, rgba(20,184,166,0.22), transparent 55%), radial-gradient(ellipse 60% 45% at 88% 78%, rgba(15,23,42,0.55), transparent 50%), linear-gradient(165deg, #020617 0%, #0f172a 42%, #1e293b 72%, #020617 100%)",
        }}
      />
      <header className="relative z-10 flex items-center justify-end px-6 py-4">
        <Link href="/login">
          <Button size="sm" variant="outline" className="border-slate-600 text-slate-100 hover:bg-slate-800">
            Sign in
          </Button>
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <BrandMark
          size="lg"
          showWordmark
          inverted
          className="mb-5"
          wordmarkClassName="text-4xl sm:text-5xl"
        />
        <p className="max-w-md text-sm text-slate-300 sm:text-base">
          {brand.tagline} for stock, sales, and checkout.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg">Sign in</Button>
          </Link>
          <Link href="/register">
            <Button
              size="lg"
              variant="outline"
              className="border-slate-600 text-slate-100 hover:bg-slate-800"
            >
              Create account
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
