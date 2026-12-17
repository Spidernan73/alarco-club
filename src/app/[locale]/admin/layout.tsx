import { PageShell } from "@/components/layout/page-shell";
import { AdminLayout } from "@/components/screens/admin";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <AdminLayout>{children}</AdminLayout>
    </PageShell>
  );
}
