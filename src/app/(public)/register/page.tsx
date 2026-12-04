"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAppDispatch } from "@/app/redux";
import { Button, Field, Input } from "@/components/ui";
import { AuthScreen, errorMessage } from "@/components/shell/AuthScreen";
import { useRegisterMutation } from "@/state/api";
import { setCredentials } from "@/state/authSlice";

type Form = { name: string; email: string; password: string; password_confirmation: string };
type Errors = Partial<Record<keyof Form, string>>;

/** Same rules as the API (spec §6.1 / §7). */
function validate(form: Form): Errors {
  const errors: Errors = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Enter a valid email address";
  if (form.password.length < 6) errors.password = "Use at least 6 characters";
  if (form.password_confirmation !== form.password) errors.password_confirmation = "Passwords don't match";
  return errors;
}

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [register, { isLoading }] = useRegisterMutation();
  const [form, setForm] = useState<Form>({ name: "", email: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => ({ ...errs, [key]: undefined }));
    setFormError(null);
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      const result = await register({ ...form, name: form.name.trim(), email: form.email.trim() }).unwrap();
      dispatch(setCredentials({ user: result.user, token: result.token }));
      router.replace("/dashboard");
    } catch (err) {
      setFormError(errorMessage(err, "Couldn't create your account. Try again."));
    }
  }

  return (
    <AuthScreen
      title="Create your account"
      subtitle="You'll be signed in straight away."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <div role="alert" className="rounded-[var(--radius)] border border-[var(--danger)]/30 bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </div>
        ) : null}
        <Field label="Full name" error={errors.name}>
          {(p) => <Input {...p} autoComplete="name" value={form.name} onChange={set("name")} autoFocus />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@shop.com" value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Password" hint="At least 6 characters" error={errors.password}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set("password")} />}
        </Field>
        <Field label="Confirm password" error={errors.password_confirmation}>
          {(p) => (
            <Input {...p} type="password" autoComplete="new-password" value={form.password_confirmation} onChange={set("password_confirmation")} />
          )}
        </Field>
        <Button type="submit" size="lg" disabled={isLoading} className="mt-2 w-full">
          {isLoading ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthScreen>
  );
}
