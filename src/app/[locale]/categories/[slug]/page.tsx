import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { OffersScreen } from "@/components/screens/offers";
import { categories } from "@/lib/mock-data";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return (
    <PageShell>
      <OffersScreen key={category.id} initialCategory={category.id} />
    </PageShell>
  );
}
