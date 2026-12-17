import { PageShell } from "@/components/layout/page-shell";
import { AccountLayout } from "@/components/screens/account";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <AccountLayout>{children}</AccountLayout>
    </PageShell>
  );
}
