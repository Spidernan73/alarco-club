import { PageShell } from "@/components/layout/page-shell";
import { SupplierDetailScreen } from "@/components/screens/suppliers";

export default async function SupplierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <PageShell>
      <SupplierDetailScreen slug={slug} />
    </PageShell>
  );
}
