import { AdminShell } from "@/components/shell/AdminShell";
import { Toaster } from "@/components/ui";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Toaster>
      <AdminShell>{children}</AdminShell>
    </Toaster>
  );
}
