import { PageShell } from "@/components/layout/page-shell";
import { SupplierLayout } from "@/components/screens/supplier";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <SupplierLayout>{children}</SupplierLayout>
    </PageShell>
  );
}
