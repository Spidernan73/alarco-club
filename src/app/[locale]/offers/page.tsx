import { PageShell } from "@/components/layout/page-shell";
import { OffersScreen } from "@/components/screens/offers";
import { categories } from "@/lib/mock-data";

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category, q } = await searchParams;
  const match = categories.find((c) => c.slug === category);
  return (
    <PageShell>
      <OffersScreen initialCategory={match?.id} initialQuery={q ?? ""} />
    </PageShell>
  );
}
