import { OfferEditorScreen } from "@/components/screens/supplier";
import type { OfferType } from "@/lib/types";

const types: OfferType[] = ["product", "store_coupon", "voucher"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  return <OfferEditorScreen initialType={types.find((t) => t === type)} />;
}
