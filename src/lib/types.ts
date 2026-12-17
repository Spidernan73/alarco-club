// Mirrors the approved database schema (Step 1) so the MVP can be wired to
// Supabase in Step 3 without reshaping the UI.

export type I18nText = { el: string; en?: string };

export type Role = "guest" | "starter" | "vip" | "supplier" | "admin";
export type AccessTier = "starter" | "vip";

export type OfferType = "product" | "store_coupon" | "voucher";
export type OfferStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "paused"
  | "archived";
export type CodeMode = "none" | "shared" | "unique_pool";
export type DiscountKind = "percent" | "fixed_amount" | "free_shipping";
export type SupplierStatus = "pending" | "approved" | "rejected" | "suspended";
export type ApplicationStatus =
  | "new"
  | "scheduled"
  | "installed"
  | "expired"
  | "cancelled";
export type ApplicationKind = "new" | "upgrade" | "renewal";
export type TimeSlot = "morning" | "midday" | "afternoon" | "evening";
export type ClaimStatus = "active" | "redeemed" | "expired";
export type PaymentMethod = "free" | "cash_on_site" | "card_on_site";

export interface Category {
  id: string;
  slug: string;
  name: I18nText;
  icon: string;
  hue: number; // drives the placeholder artwork
}

export interface Supplier {
  id: string;
  slug: string;
  name: string;
  description: I18nText;
  eshopUrl: string;
  categoryId: string;
  contactEmail: string;
  status: SupplierStatus;
  isFeatured: boolean;
  couponQueryParam?: string;
  initials: string;
  hue: number;
  createdAt: string;
}

export interface OfferStats {
  views: number;
  claims: number;
  clicks: number;
}

export interface Offer {
  id: string;
  slug: string;
  supplierId: string;
  categoryId: string;
  type: OfferType;
  status: OfferStatus;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  terms: I18nText;
  minTier: AccessTier;
  originalPriceCents?: number;
  memberPriceCents?: number;
  discountKind?: DiscountKind;
  discountValue?: number;
  minOrderCents?: number;
  voucherValueCents?: number;
  discountPercent?: number;
  estSavingsCents: number;
  destinationUrl: string;
  codeMode: CodeMode;
  sharedCode?: string;
  pool: string[]; // unassigned unique codes (only suppliers and admins receive them)
  outOfCodes?: boolean; // live mode: the database reports an empty pool
  autoApply: boolean;
  endsAt?: string;
  perMemberLimit: number;
  isFeatured: boolean;
  rejectionReason?: string;
  stats: OfferStats;
  createdAt: string;
}

/** Physical products a package can include. */
export type PackageProduct = "filter" | "camera";

export interface FilterPackage {
  id: string;
  slug: string;
  name: I18nText;
  tagline: I18nText;
  filterModel: I18nText;
  features: I18nText[];
  welcomeGift?: I18nText;
  products: PackageProduct[]; // what arrives at the member's home
  cartridgeMonths: number;
  productPriceCents: number;
  installationFeeCents: number;
  unlocksTier: AccessTier;
  accessDays: number;
  isActive: boolean;
  isHighlighted: boolean;
  sortOrder: number;
}

export interface FilterApplication {
  id: string;
  packageId: string;
  kind: ApplicationKind;
  status: ApplicationStatus;
  fullName: string;
  phone: string;
  city: string;
  region: string;
  email?: string;
  preferredDate?: string;
  preferredSlot?: TimeSlot;
  scheduledAt?: string;
  installedAt?: string;
  priceCents: number;
  installationFeeCents: number;
  paymentMethod?: PaymentMethod;
  isDemoUser?: boolean; // belongs to the person testing the MVP
  createdAt: string;
}

export interface Claim {
  id: string;
  offerId: string;
  code?: string;
  status: ClaimStatus;
  estSavingsCents: number;
  claimedAt: string;
  expiresAt?: string;
  redeemedAt?: string;
}

export interface Membership {
  tier: AccessTier;
  packageId: string;
  startsAt: string;
  endsAt: string; // next cartridge change
}
