"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAppDispatch } from "@/app/redux";
import { Button, Field, Input } from "@/components/ui";
import { AuthScreen, errorMessage } from "@/components/shell/AuthScreen";
import { safeNext } from "@/components/shell/guards";
import { useLoginMutation } from "@/state/api";
import { setCredentials } from "@/state/authSlice";

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [login, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password");
      return;
    }
    try {
      const result = await login({ email: email.trim(), password }).unwrap();
      dispatch(setCredentials({ user: result.user, token: result.token }));
      router.replace(safeNext(next));
    } catch (err) {
      setError(errorMessage(err, "Couldn't sign you in. Try again."));
    }
  }

  return (
    <AuthScreen
      title="Sign in"
      subtitle="Welcome back. Sign in to continue."
      footer={
        <>
          New here?{" "}
          <Link href="/register" className="font-medium text-[var(--accent)] hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {error ? (
          <div role="alert" className="rounded-[var(--radius)] border border-[var(--danger)]/30 bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {error}
          </div>
        ) : null}

        <Field label="Email">
          {(p) => (
            <Input
              {...p}
              type="email"
              autoComplete="email"
              placeholder="you@shop.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              autoFocus
            />
          )}
        </Field>

        <Field label="Password">
          {(p) => (
            <div className="relative">
              <Input
                {...p}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          )}
        </Field>

        <Button type="submit" size="lg" disabled={isLoading} className="mt-2 w-full">
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthScreen>
  );
}
