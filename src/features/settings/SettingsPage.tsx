"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { Building2, KeyRound, Monitor, Tags, User, UserRound, Users } from "lucide-react";
import { useSession } from "@/components/shell/useSession";
import { PageHeader, SkeletonRows } from "@/components/ui";
import type { Policy } from "@/lib/access";
import { CategoriesTab, CustomersTab, SuppliersTab } from "./MasterDataTabs";
import { PermissionsTab } from "./PermissionsTab";
import { ProfileTab } from "./ProfileTab";
import { SystemTab } from "./SystemTab";
import { panelId, tabId, Tabs, type TabItem } from "./Tabs";
import { UsersTab } from "./UsersTab";

const TABS = [
  { key: "profile", label: "Profile", icon: <User className="h-4 w-4" /> },
  { key: "users", label: "Users", icon: <Users className="h-4 w-4" />, policy: "usersAdmin" },
  { key: "permissions", label: "Permissions", icon: <KeyRound className="h-4 w-4" />, policy: "permissionsAdmin" },
  { key: "customers", label: "Customers", icon: <UserRound className="h-4 w-4" />, policy: "customerWrite" },
  { key: "suppliers", label: "Suppliers", icon: <Building2 className="h-4 w-4" />, policy: "masterDataWrite" },
  { key: "categories", label: "Categories", icon: <Tags className="h-4 w-4" />, policy: "masterDataWrite" },
  { key: "system", label: "System", icon: <Monitor className="h-4 w-4" /> },
] as const satisfies readonly (TabItem<string> & { policy?: Policy })[];

type TabKey = (typeof TABS)[number]["key"];

const PANELS: Record<TabKey, () => React.JSX.Element> = {
  profile: ProfileTab,
  users: UsersTab,
  permissions: PermissionsTab,
  customers: CustomersTab,
  suppliers: SuppliersTab,
  categories: CategoriesTab,
  system: SystemTab,
};

/** /settings?tab=… : one page, the tabs this user may use. */
export function SettingsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { allowed, ready } = useSession();

  const tabs = useMemo(() => TABS.filter((t) => !("policy" in t) || allowed(t.policy)), [allowed]);
  const requested = params.get("tab");
  const active: TabKey = tabs.find((t) => t.key === requested)?.key ?? "profile";

  const select = useCallback(
    (key: TabKey) => {
      const next = new URLSearchParams(params.toString());
      if (key === "profile") next.delete("tab");
      else next.set("tab", key);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const Panel = PANELS[active];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Settings" description="Your profile, people and permissions, and the master data shared across the shop." />
      {ready ? (
        <>
          <Tabs items={tabs} value={active} onChange={select} label="Settings sections" />
          <div role="tabpanel" id={panelId(active)} aria-labelledby={tabId(active)} className="min-w-0">
            <Panel />
          </div>
        </>
      ) : (
        <SkeletonRows rows={8} />
      )}
    </div>
  );
}
