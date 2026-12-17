import { PageShell } from "@/components/layout/page-shell";
import { JoinFormScreen } from "@/components/screens/join";

export default async function JoinFormPage({ params }: { params: Promise<{ package: string }> }) {
  const { package: slug } = await params;
  return (
    <PageShell>
      <JoinFormScreen slug={slug} />
    </PageShell>
  );
}
