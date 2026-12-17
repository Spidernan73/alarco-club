import { GoScreen } from "@/components/screens/go";

export default async function GoPage({ params }: { params: Promise<{ claimId: string }> }) {
  const { claimId } = await params;
  return <GoScreen claimId={claimId} />;
}
