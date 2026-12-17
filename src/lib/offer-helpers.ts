import type { Offer, Supplier } from "./types";
import { formatMoney } from "./utils";

/** Short headline for the savings badge, e.g. "-28%", "25 €", "Free shipping". */
export function savingsBadge(offer: Offer, locale: string, freeShippingLabel: string): string {
  if (offer.type === "voucher" && offer.voucherValueCents) {
    return formatMoney(offer.voucherValueCents, locale);
  }
  if (offer.type === "store_coupon") {
    if (offer.discountKind === "free_shipping") return freeShippingLabel;
    if (offer.discountKind === "fixed_amount" && offer.discountValue) {
      return `-${formatMoney(offer.discountValue * 100, locale)}`;
    }
  }
  return offer.discountPercent ? `-${offer.discountPercent}%` : "";
}

/** The outbound URL: destination + UTM + optional auto-apply coupon parameter. */
export function buildOutboundUrl(offer: Offer, supplier: Supplier | undefined, code?: string): string {
  const url = new URL(offer.destinationUrl);
  url.searchParams.set("utm_source", "alarco_club");
  url.searchParams.set("utm_medium", "perks");
  url.searchParams.set("utm_campaign", offer.slug);
  if (offer.autoApply && supplier?.couponQueryParam && code) {
    url.searchParams.set(supplier.couponQueryParam, code);
  }
  return url.toString();
}
