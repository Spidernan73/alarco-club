import { AdminOffersScreen } from "@/components/screens/admin";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <AdminOffersScreen initialStatus={status} />;
}
