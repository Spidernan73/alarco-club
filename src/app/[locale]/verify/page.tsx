import { VerifyScreen } from "@/components/screens/auth";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ via?: string }>;
}) {
  const { via } = await searchParams;
  return <VerifyScreen via={via === "email" ? "email" : "sms"} />;
}
