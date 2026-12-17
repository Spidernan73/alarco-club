import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { LegalScreen } from "@/components/screens/info";

const docs = ["terms", "privacy", "cookies"] as const;

export default async function Page({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const match = docs.find((d) => d === doc);
  if (!match) notFound();
  return (
    <PageShell>
      <LegalScreen doc={match} />
    </PageShell>
  );
}
