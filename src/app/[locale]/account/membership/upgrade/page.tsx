import { UpgradeScreen } from "@/components/screens/account";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>;
}) {
  const { package: selected } = await searchParams;
  return <UpgradeScreen selected={selected} />;
}
