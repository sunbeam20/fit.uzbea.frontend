"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { Eye, EyeOff, LogIn, Mail, Lock } from "lucide-react";
import { useLoginMutation } from "@/state/api";
import { setCredentials } from "@/state/authSlice";
import { RootState } from "@/app/redux";
import Link from "next/link";
import { Button, Input } from "@/components/ui";
import { BrandMark } from "@/components/brand/BrandMark";
import { brand } from "@/lib/brand";

const LoginPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [login, { isLoading }] = useLoginMutation();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) router.push("/");
  }, [isAuthenticated, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError("Please fill in all fields");
      return;
    }
    try {
      const result = await login(formData).unwrap();
      localStorage.setItem("token", result.token);
      dispatch(
        setCredentials({
          user: {
            ...result.user,
            role_id: result.user.role_id,
            Roles: result.user.Roles,
            created_at: result.user.createdAt || new Date().toISOString(),
            updated_at: result.user.updatedAt || new Date().toISOString(),
          },
          token: result.token,
        }),
      );
      router.push("/");
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "data" in err
          ? (err as { data?: { message?: string } }).data?.message
          : undefined;
      setError(message || "Login failed. Please try again.");
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg)] p-4">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 20% 20%, rgba(13,148,136,0.18), transparent 55%), radial-gradient(ellipse 70% 50% at 90% 80%, rgba(15,23,42,0.12), transparent 50%), linear-gradient(160deg, #0f172a 0%, #1e293b 45%, #0f172a 100%)",
        }}
      />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandMark
              size="lg"
              showWordmark
              inverted
              wordmarkClassName="text-3xl sm:text-4xl"
            />
          </div>
          <p className="mt-1 text-sm text-slate-400">{brand.tagline}</p>
          <p className="mt-3 text-sm text-slate-300">Sign in to continue</p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-white/10 bg-slate-950/70 p-6 shadow-[var(--shadow)] backdrop-blur sm:p-8">
          {error && (
            <div className="mb-4 rounded-[var(--radius)] border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="border-slate-700 bg-slate-900/80 pl-9 text-slate-100"
                  placeholder="admin@example.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  className="border-slate-700 bg-slate-900/80 pl-9 pr-10 text-slate-100"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full"
              size="lg"
            >
              <LogIn className="h-4 w-4" />
              {isLoading ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Need an account?{" "}
            <Link href="/register" className="text-teal-400 hover:text-teal-300">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
