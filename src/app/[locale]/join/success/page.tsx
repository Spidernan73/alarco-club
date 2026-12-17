import { PageShell } from "@/components/layout/page-shell";
import { JoinSuccessScreen } from "@/components/screens/join";

export default async function JoinSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return (
    <PageShell>
      <JoinSuccessScreen id={id} />
    </PageShell>
  );
}
