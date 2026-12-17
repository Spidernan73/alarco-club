import { OfferEditorScreen } from "@/components/screens/supplier";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OfferEditorScreen id={id} />;
}
