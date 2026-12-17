import { PageShell } from "@/components/layout/page-shell";
import { OfferDetailScreen } from "@/components/screens/offer-detail";

export default async function OfferPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <PageShell>
      <OfferDetailScreen slug={slug} />
    </PageShell>
  );
}
