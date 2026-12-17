// Live data layer: every store action in Supabase mode goes through here.
// Rows are mapped to the same shapes the demo uses, so the screens do not
// care where the data comes from.
import type { User } from "@supabase/supabase-js";
import { categories } from "./mock-data";
import { supabase } from "./supabase";
import type {
  AccessTier,
  ApplicationStatus,
  Claim,
  FilterApplication,
  FilterPackage,
  I18nText,
  Membership,
  Offer,
  OfferStatus,
  Role,
  Supplier,
  SupplierStatus,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export interface LiveUser {
  id: string;
  email?: string;
  phone?: string;
  fullName?: string;
}

export interface LiveSnapshot {
  user: LiveUser | null;
  role: Role;
  membership: Membership | null;
  mySupplierId: string | null;
  offers: Offer[];
  suppliers: Supplier[];
  packages: FilterPackage[];
  applications: FilterApplication[];
  claims: Claim[];
  favorites: string[];
}

// Categories are a fixed list in the app; the database rows share the slugs.
let categoryMap: { toApp: Map<string, string>; toDb: Map<string, string> } | null = null;

async function loadCategoryMap() {
  if (categoryMap) return categoryMap;
  const { data, error } = await supabase().from("categories").select("id, slug");
  if (error) throw error;
  const toApp = new Map<string, string>();
  const toDb = new Map<string, string>();
  for (const row of data ?? []) {
    const local = categories.find((c) => c.slug === row.slug);
    if (!local) continue;
    toApp.set(row.id, local.id);
    toDb.set(local.id, row.id);
  }
  categoryMap = { toApp, toDb };
  return categoryMap;
}

const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const opt = <T,>(v: T | null | undefined): T | undefined => (v === null || v === undefined ? undefined : v);
const text = (v: I18nText | null | undefined): I18nText => v ?? { el: "", en: "" };

function mapSupplier(r: Row, cat: Map<string, string>): Supplier {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: text(r.description),
    eshopUrl: r.eshop_url,
    categoryId: cat.get(r.category_id) ?? categories[0].id,
    contactEmail: r.contact_email ?? "",
    status: r.status,
    isFeatured: r.is_featured,
    couponQueryParam: opt(r.coupon_query_param),
    initials: r.initials ?? r.name.slice(0, 2).toUpperCase(),
    hue: r.hue,
    createdAt: r.created_at,
  };
}

function mapPackage(r: Row): FilterPackage {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: text(r.tagline),
    filterModel: text(r.filter_model),
    features: r.features ?? [],
    welcomeGift: opt(r.welcome_gift),
    products: r.products?.length ? r.products : ["filter"],
    cartridgeMonths: r.cartridge_months,
    productPriceCents: r.product_price_cents,
    installationFeeCents: r.installation_fee_cents,
    unlocksTier: r.unlocks_tier,
    accessDays: r.access_days,
    isActive: r.is_active,
    isHighlighted: r.is_highlighted,
    sortOrder: r.sort_order,
  };
}

/** Works for rows of both public.offers and the offers_catalog view. */
function mapOffer(r: Row, cat: Map<string, string>): Offer {
  return {
    id: r.id,
    slug: r.slug,
    supplierId: r.supplier_id,
    categoryId: cat.get(r.category_id) ?? categories[0].id,
    type: r.type,
    status: r.status,
    title: r.title,
    summary: text(r.summary),
    description: text(r.description),
    terms: text(r.terms),
    minTier: r.min_tier,
    originalPriceCents: opt(r.original_price_cents),
    memberPriceCents: opt(r.member_price_cents),
    discountKind: opt(r.discount_kind),
    discountValue: r.discount_value === null || r.discount_value === undefined ? undefined : Number(r.discount_value),
    minOrderCents: opt(r.min_order_cents),
    voucherValueCents: opt(r.voucher_value_cents),
    discountPercent: opt(r.discount_percent),
    estSavingsCents: r.est_savings_cents,
    destinationUrl: r.destination_url ?? "https://example.com",
    codeMode: r.code_mode,
    pool: [],
    outOfCodes: Boolean(r.is_out_of_codes),
    autoApply: r.auto_apply,
    endsAt: opt(r.ends_at),
    perMemberLimit: r.per_member_limit,
    isFeatured: r.is_featured,
    rejectionReason: opt(r.rejection_reason),
    stats: { views: r.views_count ?? 0, claims: r.claims_count ?? 0, clicks: r.clicks_count ?? 0 },
    createdAt: r.created_at,
  };
}

function mapClaim(r: Row): Claim {
  return {
    id: r.id,
    offerId: r.offer_id,
    code: opt(r.code),
    status: r.status,
    estSavingsCents: r.est_savings_cents,
    claimedAt: r.claimed_at,
    expiresAt: opt(r.expires_at),
    redeemedAt: opt(r.redeemed_at),
  };
}

function mapApplication(r: Row, me: string | undefined): FilterApplication {
  return {
    id: r.id,
    packageId: r.package_id,
    kind: r.kind,
    status: r.status,
    fullName: r.full_name,
    phone: r.phone,
    city: r.city,
    region: r.region ?? "",
    email: opt(r.email),
    preferredDate: opt(r.preferred_date),
    preferredSlot: opt(r.preferred_slot),
    scheduledAt: opt(r.scheduled_at),
    installedAt: opt(r.installed_at),
    priceCents: r.price_cents,
    installationFeeCents: r.installation_fee_cents,
    paymentMethod: opt(r.payment_method),
    isDemoUser: r.user_id === me,
    createdAt: r.created_at,
  };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/** Everything the signed-in person (or a visitor) is allowed to see. */
export async function loadSnapshot(authUser: User | null): Promise<LiveSnapshot> {
  const db = supabase();
  const cat = (await loadCategoryMap()).toApp;
  const me = authUser?.id;

  const [catalogRows, supplierRows, packageRows] = await Promise.all([
    db.from("offers_catalog").select("*").then(check),
    db.from("suppliers").select("*").order("created_at").then(check),
    db.from("packages").select("*").order("sort_order").then(check),
  ]);

  const offers = new Map<string, Offer>();
  for (const r of catalogRows ?? []) offers.set(r.id, mapOffer(r, cat));

  let role: Role = "guest";
  let membership: Membership | null = null;
  let mySupplierId: string | null = null;
  let user: LiveUser | null = null;
  let claims: Claim[] = [];
  let favorites: string[] = [];
  let applications: FilterApplication[] = [];

  if (me) {
    const [profile, links, access, claimRows, favoriteRows, applicationRows] = await Promise.all([
      db.from("profiles").select("role, full_name, email, phone").eq("id", me).maybeSingle().then(check),
      db.from("supplier_users").select("supplier_id").eq("user_id", me).then(check),
      db.rpc("current_access").then(check),
      db.from("claims").select("*").eq("user_id", me).order("claimed_at", { ascending: false }).then(check),
      db.from("favorites").select("offer_id").eq("user_id", me).then(check),
      db.from("filter_applications").select("*").order("created_at", { ascending: false }).then(check),
    ]);

    user = {
      id: me,
      email: opt(profile?.email) ?? authUser?.email,
      phone: opt(profile?.phone) ?? authUser?.phone,
      fullName: opt(profile?.full_name),
    };
    mySupplierId = links?.[0]?.supplier_id ?? null;
    const row = Array.isArray(access) ? access[0] : access;
    if (row?.tier) {
      membership = {
        tier: row.tier as AccessTier,
        packageId: row.package_id,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
      };
    }
    role =
      profile?.role === "admin"
        ? "admin"
        : mySupplierId
          ? "supplier"
          : membership
            ? membership.tier
            : "guest";

    claims = (claimRows ?? []).map(mapClaim);
    favorites = (favoriteRows ?? []).map((f: Row) => f.offer_id);
    applications = (applicationRows ?? []).map((r: Row) => mapApplication(r, me));

    // Suppliers and admins also work with rows the public catalog hides
    if (role === "admin" || role === "supplier") {
      const [ownRows, codeRows] = await Promise.all([
        db.from("offers").select("*").order("created_at", { ascending: false }).then(check),
        db.from("offer_codes").select("offer_id, code, is_shared, status").neq("status", "void").then(check),
      ]);
      for (const r of ownRows ?? []) offers.set(r.id, mapOffer(r, cat));
      for (const c of codeRows ?? []) {
        const offer = offers.get(c.offer_id);
        if (!offer) continue;
        if (c.is_shared) offer.sharedCode = c.code;
        else if (c.status === "available") offer.pool.push(c.code);
      }
      for (const offer of offers.values()) {
        if (offer.codeMode === "unique_pool") offer.outOfCodes = offer.pool.length === 0;
      }
      if (role === "supplier") {
        const own = [...offers.values()].filter((o) => o.supplierId === mySupplierId);
        const lists = await Promise.all(
          own.map((o) => db.rpc("supplier_claims", { p_offer_id: o.id }).then(check)),
        );
        claims = lists.flat().map(mapClaim);
      }
    }
  }

  return {
    user,
    role,
    membership,
    mySupplierId,
    offers: [...offers.values()],
    suppliers: (supplierRows ?? []).map((r: Row) => mapSupplier(r, cat)),
    packages: (packageRows ?? []).map(mapPackage),
    applications,
    claims,
    favorites,
  };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
function visitorId(): string {
  const key = "alarco-visitor";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(key, id);
  }
  return id;
}

export async function trackView(offerId: string) {
  await supabase().rpc("track_event", { p_offer_id: offerId, p_type: "view", p_visitor_id: visitorId() });
}

export type ClaimFailure = "locked" | "limit" | "out_of_codes" | "unavailable";

export async function claimOffer(offerId: string): Promise<Claim | ClaimFailure> {
  const { data, error } = await supabase().rpc("claim_offer", { p_offer_id: offerId });
  if (error) {
    const reason = error.message as ClaimFailure;
    if (reason === "limit" || reason === "out_of_codes" || reason === "unavailable") return reason;
    return "locked"; // also covers not_authenticated
  }
  return mapClaim(data);
}

export interface RedirectInfo {
  code?: string;
  supplierName: string;
  url: string;
}

/** Destination for /go/:claimId. Records the outbound click on the server. */
export async function claimRedirect(claimId: string): Promise<RedirectInfo | null> {
  if (!isUuid(claimId)) return null;
  const { data, error } = await supabase().rpc("claim_redirect", { p_claim_id: claimId });
  if (error || !data) return null;
  const url = new URL(data.destination_url);
  for (const [k, v] of Object.entries((data.utm_defaults ?? {}) as Record<string, string>)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set("utm_campaign", data.offer_slug);
  if (data.auto_apply && data.coupon_query_param && data.code) {
    url.searchParams.set(data.coupon_query_param, data.code);
  }
  return { code: opt(data.code), supplierName: data.supplier_name, url: url.toString() };
}

export async function toggleFavorite(userId: string, offerId: string, on: boolean) {
  const db = supabase();
  if (on) check(await db.from("favorites").upsert({ user_id: userId, offer_id: offerId }));
  else check(await db.from("favorites").delete().eq("user_id", userId).eq("offer_id", offerId));
}

export async function markRedeemed(claimId: string) {
  check(await supabase().rpc("mark_redeemed", { p_claim_id: claimId }));
}

export type ApplicationInput = Omit<FilterApplication, "id" | "status" | "createdAt" | "isDemoUser">;

export async function submitApplication(input: ApplicationInput, locale: string): Promise<FilterApplication> {
  const { data: session } = await supabase().auth.getUser();
  const row = check(
    await supabase().rpc("submit_application", {
      p_package_id: input.packageId,
      p_kind: input.kind,
      p_full_name: input.fullName,
      p_phone: input.phone,
      p_city: input.city,
      p_region: input.region || null,
      p_email: input.email ?? null,
      p_preferred_date: input.preferredDate ?? null,
      p_preferred_slot: input.preferredSlot ?? null,
      p_locale: locale,
    }),
  );
  return mapApplication(row, session.user?.id);
}

export async function setApplicationStatus(id: string, status: ApplicationStatus) {
  check(await supabase().rpc("set_application_status", { p_application_id: id, p_status: status }));
}

export async function savePackage(pkg: FilterPackage) {
  check(
    await supabase()
      .from("packages")
      .upsert({
        id: isUuid(pkg.id) ? pkg.id : crypto.randomUUID(),
        slug: pkg.slug,
        name: pkg.name,
        tagline: pkg.tagline,
        filter_model: pkg.filterModel,
        features: pkg.features,
        welcome_gift: pkg.welcomeGift ?? null,
        products: pkg.products,
        cartridge_months: pkg.cartridgeMonths,
        product_price_cents: pkg.productPriceCents,
        installation_fee_cents: pkg.installationFeeCents,
        unlocks_tier: pkg.unlocksTier,
        access_days: pkg.accessDays,
        is_active: pkg.isActive,
        is_highlighted: pkg.isHighlighted,
        sort_order: pkg.sortOrder,
      }),
  );
}

export async function saveOffer(offer: Offer, isAdmin: boolean) {
  const db = supabase();
  const cat = (await loadCategoryMap()).toDb;
  const id = isUuid(offer.id) ? offer.id : crypto.randomUUID();
  const row: Row = {
    id,
    supplier_id: offer.supplierId,
    category_id: cat.get(offer.categoryId),
    type: offer.type,
    slug: offer.slug,
    title: offer.title,
    summary: offer.summary,
    description: offer.description,
    terms: offer.terms,
    min_tier: offer.minTier,
    original_price_cents: offer.originalPriceCents ?? null,
    member_price_cents: offer.memberPriceCents ?? null,
    discount_kind: offer.discountKind ?? null,
    discount_value: offer.discountValue ?? null,
    min_order_cents: offer.minOrderCents ?? null,
    voucher_value_cents: offer.voucherValueCents ?? null,
    discount_percent: offer.discountPercent ?? null,
    est_savings_cents: offer.estSavingsCents,
    destination_url: offer.destinationUrl,
    code_mode: offer.codeMode,
    auto_apply: offer.autoApply,
    ends_at: offer.endsAt ?? null,
    per_member_limit: offer.perMemberLimit,
  };
  // Suppliers may only move an offer to draft or pending_review; the database
  // enforces it, so only send a status the caller is allowed to set.
  if (isAdmin || offer.status === "draft" || offer.status === "pending_review") row.status = offer.status;
  check(await db.from("offers").upsert(row));
  if (offer.codeMode === "shared") {
    check(await db.rpc("set_shared_code", { p_offer_id: id, p_code: offer.sharedCode ?? "" }));
  }
}

export async function setOfferStatus(id: string, status: OfferStatus, reason: string | undefined, isAdmin: boolean) {
  const db = supabase();
  if (isAdmin) check(await db.rpc("moderate_offer", { p_offer_id: id, p_status: status, p_reason: reason ?? null }));
  else check(await db.from("offers").update({ status }).eq("id", id));
}

export async function setOfferFeatured(id: string, featured: boolean) {
  check(await supabase().rpc("set_offer_featured", { p_offer_id: id, p_featured: featured }));
}

export async function importCodes(offerId: string, codes: string[]) {
  const data = check(await supabase().rpc("import_codes", { p_offer_id: offerId, p_codes: codes }));
  return { inserted: Number(data.inserted), duplicates: Number(data.duplicates) };
}

export async function setSupplierStatus(id: string, status: SupplierStatus) {
  check(await supabase().rpc("moderate_supplier", { p_supplier_id: id, p_status: status }));
}

export async function setSupplierFeatured(id: string, featured: boolean) {
  check(await supabase().rpc("set_supplier_featured", { p_supplier_id: id, p_featured: featured }));
}

export async function saveSupplier(s: Supplier) {
  const cat = (await loadCategoryMap()).toDb;
  check(
    await supabase()
      .from("suppliers")
      .update({
        name: s.name,
        description: s.description,
        eshop_url: s.eshopUrl,
        category_id: cat.get(s.categoryId),
        contact_email: s.contactEmail,
        coupon_query_param: s.couponQueryParam ?? null,
      })
      .eq("id", s.id),
  );
}

export async function registerSupplier(s: Supplier) {
  const cat = (await loadCategoryMap()).toDb;
  check(
    await supabase().rpc("register_supplier", {
      p_name: s.name,
      p_slug: s.slug,
      p_description: s.description,
      p_eshop_url: s.eshopUrl,
      p_category_id: cat.get(s.categoryId),
      p_contact_email: s.contactEmail,
    }),
  );
}
