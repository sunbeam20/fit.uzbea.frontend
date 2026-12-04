"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAppDispatch } from "@/app/redux";
import { MetaCard } from "@/components/patterns/DetailPage";
import { Badge, Button, Card, ErrorBlock, Field, Input, Skeleton, Textarea, useToast } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import { normalizeUser, updateUser } from "@/state/authSlice";
import { useSettingsProfileQuery, useSettingsProfileUpdateMutation, type AppUser } from "./api";
import { apiFieldErrors, isEmail } from "./shared";

const PROFILE_FIELDS = ["name", "email", "phone", "address"] as const;
type ProfileField = (typeof PROFILE_FIELDS)[number];
type ProfileForm = Record<ProfileField, string>;

const fromUser = (u: AppUser): ProfileForm => ({ name: u.name, email: u.email, phone: u.phone ?? "", address: u.address ?? "" });

export function ProfileTab() {
  const { data: user, isLoading, isError, refetch } = useSettingsProfileQuery();

  if (isError) return <ErrorBlock title="Couldn't load your profile" description="Check your connection and try again." onRetry={refetch} />;
  if (isLoading || !user) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-80" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <ProfileCard user={user} />
        <PasswordCard />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <MetaCard
          title="Account"
          rows={[
            { label: "User ID", value: <span className="font-mono text-xs text-[var(--accent)]">{user.userId}</span> },
            { label: "Role", value: user.Roles?.name },
            { label: "Status", value: <Badge tone={statusTone(user.status)}>{user.status}</Badge> },
            { label: "Member since", value: formatDate(user.createdAt) },
          ]}
        />
        <p className="px-1 text-xs text-[var(--text-muted)]">Your role and status are set by a Super Admin.</p>
      </div>
    </div>
  );
}

function ProfileCard({ user }: { user: AppUser }) {
  const toast = useToast();
  const dispatch = useAppDispatch();
  const [save, { isLoading }] = useSettingsProfileUpdateMutation();
  const [form, setForm] = useState<ProfileForm>(() => fromUser(user));
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});

  // Reset when the saved profile changes (after a save or refetch).
  useEffect(() => setForm(fromUser(user)), [user]);

  const saved = fromUser(user);
  const dirty = PROFILE_FIELDS.some((f) => form[f].trim() !== saved[f]);
  const set = (f: ProfileField) => (value: string) => {
    setForm((prev) => ({ ...prev, [f]: value }));
    setErrors((prev) => ({ ...prev, [f]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<ProfileField, string>> = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!isEmail(form.email)) next.email = "Enter a valid email address";
    setErrors(next);
    if (Object.keys(next).length) return;

    // Send only what changed; "" clears phone / address.
    const body: Partial<ProfileForm> = {};
    for (const f of PROFILE_FIELDS) if (form[f].trim() !== saved[f]) body[f] = form[f].trim();
    try {
      const updated = await save(body).unwrap();
      dispatch(updateUser(normalizeUser(updated)));
      toast.success("Profile saved");
    } catch (err) {
      const { fields, form: message } = apiFieldErrors(err, PROFILE_FIELDS);
      setErrors(fields);
      if (message) toast.error(message);
    }
  };

  return (
    <Card title="Profile" description="Your name and contact details.">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" />}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} autoComplete="tel" />}
        </Field>
        <Field label="Address" error={errors.address} className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={2} value={form.address} onChange={(e) => set("address")(e.target.value)} autoComplete="street-address" />}
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="secondary" disabled={!dirty || isLoading} onClick={() => {
              setForm(saved);
              setErrors({});
            }}>
            Discard
          </Button>
          <Button type="submit" disabled={!dirty || isLoading}>
            {isLoading ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirm: "" };
type PasswordField = keyof typeof EMPTY_PASSWORDS;

function PasswordCard() {
  const toast = useToast();
  const [save, { isLoading }] = useSettingsProfileUpdateMutation();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<Partial<Record<PasswordField, string>>>({});

  const set = (f: PasswordField) => (value: string) => {
    setForm((prev) => ({ ...prev, [f]: value }));
    setErrors((prev) => ({ ...prev, [f]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<PasswordField, string>> = {};
    if (!form.currentPassword) next.currentPassword = "Enter your current password";
    if (form.newPassword.length < 6) next.newPassword = "Use at least 6 characters";
    else if (form.newPassword === form.currentPassword) next.newPassword = "Choose a password different from the current one";
    if (form.confirm !== form.newPassword) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      await save({ currentPassword: form.currentPassword, newPassword: form.newPassword }).unwrap();
      setForm(EMPTY_PASSWORDS);
      toast.success("Password changed");
    } catch (err) {
      const { fields, form: message } = apiFieldErrors(err, ["currentPassword", "newPassword"] as const);
      // "Current password is incorrect" names no field id; put it on the current-password box.
      if (message && /current password/i.test(message)) setErrors({ currentPassword: message });
      else {
        setErrors(fields);
        if (message) toast.error(message);
      }
    }
  };

  return (
    <Card title="Change password" description="At least 6 characters. You stay signed in on this device.">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" error={errors.currentPassword}>
          {(p) => <Input {...p} type="password" value={form.currentPassword} onChange={(e) => set("currentPassword")(e.target.value)} autoComplete="current-password" />}
        </Field>
        <Field label="New password" error={errors.newPassword}>
          {(p) => <Input {...p} type="password" value={form.newPassword} onChange={(e) => set("newPassword")(e.target.value)} autoComplete="new-password" />}
        </Field>
        <Field label="Confirm new password" error={errors.confirm}>
          {(p) => <Input {...p} type="password" value={form.confirm} onChange={(e) => set("confirm")(e.target.value)} autoComplete="new-password" />}
        </Field>
        <div className="flex justify-end sm:col-span-3">
          <Button type="submit" disabled={isLoading || !form.currentPassword || !form.newPassword}>
            {isLoading ? "Changing…" : "Change password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
