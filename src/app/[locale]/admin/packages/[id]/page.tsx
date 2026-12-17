import { PackageEditorScreen } from "@/components/screens/admin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageEditorScreen id={id} />;
}
