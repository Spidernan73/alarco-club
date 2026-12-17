"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BarChart3, CircleCheckBig, Clock, Eye, FileUp, LayoutGrid, MousePointerClick, Pause, Pencil, Play,
  Plus, Send, Store, Tag, Ticket, TriangleAlert, UserRound,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { categories } from "@/lib/mock-data";
import { savingsBadge } from "@/lib/offer-helpers";
import { useStore } from "@/lib/store";
import type { CodeMode, DiscountKind, Offer, OfferStatus, OfferType, Supplier } from "@/lib/types";
import { cn, formatDate, slugify, tr, uid } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { SectionLayout, SectionNav } from "@/components/layout/section-nav";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/form";
import { I18nField } from "@/components/ui/i18n-field";
import { Bar, Stat } from "@/components/ui/stat";
import { NotFoundState, RequireRole } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

export const offerStatusTone: Record<OfferStatus, "emerald" | "neutral" | "amber" | "red" | "navy"> = {
  approved: "emerald",
  pending_review: "amber",
  draft: "neutral",
  rejected: "red",
  paused: "neutral",
  archived: "neutral",
};

function useMySupplier() {
  const { suppliers, offers, mySupplierId } = useStore();
  // RequireRole(["supplier"]) guarantees the supplier exists below the layout
  const supplier = suppliers.find((s) => s.id === mySupplierId)!;
  return { supplier, offers: offers.filter((o) => o.supplierId === mySupplierId) };
}

export function SupplierLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("supplier");
  return (
    <RequireRole roles={["supplier"]}>
      <SectionLayout
        nav={
          <SectionNav
            title={t("nav.title")}
            items={[
              { href: "/supplier", label: t("nav.overview"), icon: LayoutGrid, exact: true },
              { href: "/supplier/offers", label: t("nav.offers"), icon: Tag },
              { href: "/supplier/analytics", label: t("nav.analytics"), icon: BarChart3 },
              { href: "/supplier/profile", label: t("nav.profile"), icon: Store },
            ]}
          />
        }
      >
        {children}
      </SectionLayout>
    </RequireRole>
  );
}

const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "0%");

export function SupplierOverviewScreen() {
  const t = useTranslations("supplier");
  const ts = useTranslations("offerStatus");
  const locale = useLocale();
  const { supplier, offers } = useMySupplier();
  const totals = offers.reduce(
    (acc, o) => ({ views: acc.views + o.stats.views, claims: acc.claims + o.stats.claims, clicks: acc.clicks + o.stats.clicks }),
    { views: 0, claims: 0, clicks: 0 },
  );
  const lowStock = offers.filter((o) => o.codeMode === "unique_pool" && o.status === "approved" && o.pool.length < 10);
  const fmt = (n: number) => n.toLocaleString(locale === "en" ? "en-IE" : "el-GR");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-14 text-base" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{supplier.name}</h1>
            <Badge tone="emerald">
              <CircleCheckBig className="size-3.5" />
              {t("overview.approved")}
            </Badge>
          </div>
        </div>
        <Link href="/supplier/offers/new" className={buttonClass("accent", "md")}>
          <Plus className="size-4" />
          {t("offers.new")}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Eye} label={t("stats.views")} value={fmt(totals.views)} />
        <Stat icon={Ticket} label={t("stats.claims")} value={fmt(totals.claims)} hint={t("stats.claimRate", { rate: pct(totals.claims, totals.views) })} />
        <Stat icon={MousePointerClick} label={t("stats.clicks")} value={fmt(totals.clicks)} hint={t("stats.clickRate", { rate: pct(totals.clicks, totals.claims) })} />
        <Stat icon={Tag} label={t("stats.live")} value={String(offers.filter((o) => o.status === "approved").length)} hint={t("stats.ofTotal", { total: offers.length })} />
      </div>

      {lowStock.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50 p-5">
          <p className="flex items-center gap-2 font-bold text-amber-800">
            <TriangleAlert className="size-5" />
            {t("overview.lowStock")}
          </p>
          <ul className="mt-3 space-y-2">
            {lowStock.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-ink">{tr(o.title, locale)}</span>
                <Link href={`/supplier/offers/${o.id}/codes`} className="font-bold text-navy-700 hover:underline">
                  {t("overview.codesLeft", { count: o.pool.length })}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{t("overview.recent")}</h2>
          <Link href="/supplier/offers" className="text-sm font-bold text-navy-700 hover:underline">
            {t("overview.all")}
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {offers.slice(0, 5).map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-3">
              <Link href={`/supplier/offers/${o.id}`} className="min-w-0 truncate font-semibold text-ink hover:underline">
                {tr(o.title, locale)}
              </Link>
              <Badge tone={offerStatusTone[o.status]}>{ts(o.status)}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function SupplierOffersScreen() {
  const t = useTranslations("supplier");
  const ts = useTranslations("offerStatus");
  const to = useTranslations("offer");
  const locale = useLocale();
  const toast = useToast();
  const { offers } = useMySupplier();
  const { setOfferStatus } = useStore();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("offers.title")}</h1>
          <p className="mt-1 text-muted">{t("offers.lead")}</p>
        </div>
        <Link href="/supplier/offers/new" className={buttonClass("accent", "md")}>
          <Plus className="size-4" />
          {t("offers.new")}
        </Link>
      </div>

      <ul className="mt-6 space-y-3">
        {offers.map((o) => (
          <li key={o.id}>
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={offerStatusTone[o.status]}>{ts(o.status)}</Badge>
                    <Badge>{to(`types.${o.type}`)}</Badge>
                    <Badge tone={o.minTier === "vip" ? "gold" : "neutral"}>
                      {o.minTier === "vip" ? t("offers.vipOnly") : t("offers.allTiers")}
                    </Badge>
                    <span className="text-sm font-extrabold text-navy-800">{savingsBadge(o, locale, to("freeShipping"))}</span>
                  </div>
                  <p className="mt-2 truncate text-base font-bold text-ink">{tr(o.title, locale)}</p>
                  {o.status === "rejected" && o.rejectionReason ? (
                    <p className="mt-1 text-sm text-red-700">{t("offers.rejected", { reason: o.rejectionReason })}</p>
                  ) : null}
                </div>
                <dl className="flex gap-5 text-center text-xs text-muted">
                  <div><dt>{t("stats.views")}</dt><dd className="text-base font-extrabold text-ink">{o.stats.views}</dd></div>
                  <div><dt>{t("stats.claims")}</dt><dd className="text-base font-extrabold text-ink">{o.stats.claims}</dd></div>
                  <div><dt>{t("stats.clicks")}</dt><dd className="text-base font-extrabold text-ink">{o.stats.clicks}</dd></div>
                </dl>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/supplier/offers/${o.id}`} className={buttonClass("outline", "sm")}>
                  <Pencil className="size-4" />
                  {t("offers.edit")}
                </Link>
                {o.codeMode === "unique_pool" ? (
                  <Link href={`/supplier/offers/${o.id}/codes`} className={buttonClass("outline", "sm")}>
                    <Ticket className="size-4" />
                    {t("offers.codes", { count: o.pool.length })}
                  </Link>
                ) : null}
                {o.status === "approved" ? (
                  <Button variant="ghost" size="sm" onClick={() => setOfferStatus(o.id, "paused")}>
                    <Pause className="size-4" />
                    {t("offers.pause")}
                  </Button>
                ) : null}
                {o.status === "paused" ? (
                  <Button variant="ghost" size="sm" onClick={() => setOfferStatus(o.id, "approved")}>
                    <Play className="size-4" />
                    {t("offers.resume")}
                  </Button>
                ) : null}
                {o.status === "draft" || o.status === "rejected" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setOfferStatus(o.id, "pending_review");
                      toast(t("offers.submitted"));
                    }}
                  >
                    <Send className="size-4" />
                    {t("offers.submit")}
                  </Button>
                ) : null}
                {o.status === "approved" ? (
                  <Link href={`/offers/${o.slug}`} className={buttonClass("ghost", "sm")}>
                    <Eye className="size-4" />
                    {t("offers.preview")}
                  </Link>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

function blankOffer(type: OfferType, supplierId: string): Offer {
  return {
    id: uid("o"),
    slug: "",
    supplierId,
    categoryId: "c-food",
    type,
    status: "draft",
    title: { el: "", en: "" },
    summary: { el: "", en: "" },
    description: { el: "", en: "" },
    terms: { el: "", en: "" },
    minTier: "starter",
    discountKind: type === "store_coupon" ? "percent" : undefined,
    estSavingsCents: 0,
    destinationUrl: "",
    codeMode: type === "voucher" ? "unique_pool" : "shared",
    pool: [],
    autoApply: false,
    perMemberLimit: 1,
    isFeatured: false,
    stats: { views: 0, claims: 0, clicks: 0 },
    createdAt: new Date().toISOString(),
  };
}

const euros = (cents?: number) => (cents === undefined ? "" : String(cents / 100));
const toCents = (value: string) => (value === "" ? undefined : Math.round(Number(value) * 100));

export function OfferEditorScreen({ id, initialType }: { id?: string; initialType?: OfferType }) {
  const t = useTranslations("supplier");
  const to = useTranslations("offer");
  const locale = useLocale();
  const router = useRouter();
  const toast = useToast();
  const { offers, saveOffer, mySupplierId } = useStore();
  const existing = id ? offers.find((o) => o.id === id && o.supplierId === mySupplierId) : undefined;
  const [offer, setOffer] = useState<Offer>(
    () => existing ?? blankOffer(initialType ?? "product", mySupplierId ?? ""),
  );
  const set = <K extends keyof Offer>(key: K, value: Offer[K]) => setOffer((o) => ({ ...o, [key]: value }));

  if (id && !existing) return <NotFoundState backHref="/supplier/offers" />;

  const save = (status: OfferStatus) => {
    // Derived fields, computed by a database trigger in Step 3
    let discountPercent = offer.discountPercent;
    let est = offer.estSavingsCents;
    if (offer.type === "product" && offer.originalPriceCents && offer.memberPriceCents !== undefined) {
      est = Math.max(0, offer.originalPriceCents - offer.memberPriceCents);
      discountPercent = Math.round((est / offer.originalPriceCents) * 100);
    } else if (offer.type === "voucher") {
      est = offer.voucherValueCents ?? 0;
      discountPercent = undefined;
    } else if (offer.type === "store_coupon") {
      discountPercent = offer.discountKind === "percent" ? offer.discountValue : undefined;
      if (offer.discountKind === "fixed_amount") est = (offer.discountValue ?? 0) * 100;
      else if (offer.discountKind === "percent") est = Math.round(((offer.minOrderCents ?? 4000) * (offer.discountValue ?? 0)) / 100);
      else est = 450;
    }
    saveOffer({
      ...offer,
      status,
      discountPercent,
      estSavingsCents: est,
      slug: offer.slug || `${slugify(offer.title.en || offer.title.el)}-${offer.id.slice(-4)}`,
    });
    toast(status === "pending_review" ? t("offers.submitted") : t("editor.saved"));
    router.push("/supplier/offers");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save(existing && existing.status !== "draft" && existing.status !== "rejected" ? existing.status : "pending_review");
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
          {existing ? t("editor.editTitle") : t("editor.newTitle")}
        </h1>
        <p className="mt-1 text-muted">{t("editor.lead")}</p>
      </div>

      <Card className="p-6">
        <p className="mb-3 text-sm font-semibold text-ink">{t("editor.type")}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {(["product", "store_coupon", "voucher"] as const).map((type) => (
            <button
              key={type}
              type="button"
              disabled={!!existing}
              onClick={() => setOffer((o) => ({ ...blankOffer(type, o.supplierId), id: o.id, title: o.title, summary: o.summary, description: o.description, terms: o.terms, destinationUrl: o.destinationUrl }))}
              aria-pressed={offer.type === type}
              className={cn(
                "rounded-2xl border p-4 text-left transition-colors disabled:opacity-60",
                offer.type === type ? "border-emerald-600 bg-emerald-50" : "border-line hover:border-navy-600",
              )}
            >
              <span className="block text-sm font-bold text-ink">{to(`types.${type}`)}</span>
              <span className="mt-1 block text-xs text-muted">{t(`editor.typeHint.${type}`)}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-5 p-6">
        <h2 className="text-lg font-bold text-ink">{t("editor.content")}</h2>
        <I18nField label={t("editor.title")} value={offer.title} onChange={(v) => set("title", v)} required />
        <I18nField label={t("editor.summary")} value={offer.summary} onChange={(v) => set("summary", v)} />
        <I18nField label={t("editor.description")} value={offer.description} onChange={(v) => set("description", v)} multiline />
        <I18nField label={t("editor.terms")} value={offer.terms} onChange={(v) => set("terms", v)} multiline />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("editor.category")}>
            <Select value={offer.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{tr(c.name, locale)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("editor.photos")} hint={t("editor.photosHint")}>
            <Input type="file" accept="image/*" multiple className="py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-xs file:font-semibold" />
          </Field>
        </div>
      </Card>

      <Card className="space-y-5 p-6">
        <h2 className="text-lg font-bold text-ink">{t("editor.value")}</h2>
        {offer.type === "product" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("editor.originalPrice")}>
              <Input required type="number" min="0" step="0.01" value={euros(offer.originalPriceCents)} onChange={(e) => set("originalPriceCents", toCents(e.target.value))} />
            </Field>
            <Field
              label={t("editor.memberPrice")}
              hint={
                offer.originalPriceCents && offer.memberPriceCents !== undefined
                  ? t("editor.discountCalc", { percent: Math.round(((offer.originalPriceCents - offer.memberPriceCents) / offer.originalPriceCents) * 100) })
                  : undefined
              }
            >
              <Input required type="number" min="0" step="0.01" value={euros(offer.memberPriceCents)} onChange={(e) => set("memberPriceCents", toCents(e.target.value))} />
            </Field>
          </div>
        ) : null}
        {offer.type === "store_coupon" ? (
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label={t("editor.discountKind")}>
              <Select value={offer.discountKind} onChange={(e) => set("discountKind", e.target.value as DiscountKind)}>
                <option value="percent">{t("editor.kinds.percent")}</option>
                <option value="fixed_amount">{t("editor.kinds.fixed_amount")}</option>
                <option value="free_shipping">{t("editor.kinds.free_shipping")}</option>
              </Select>
            </Field>
            {offer.discountKind !== "free_shipping" ? (
              <Field label={offer.discountKind === "percent" ? t("editor.percentValue") : t("editor.amountValue")}>
                <Input required type="number" min="1" value={offer.discountValue ?? ""} onChange={(e) => set("discountValue", e.target.value === "" ? undefined : Number(e.target.value))} />
              </Field>
            ) : null}
            <Field label={t("editor.minOrder")}>
              <Input type="number" min="0" step="0.01" value={euros(offer.minOrderCents)} onChange={(e) => set("minOrderCents", toCents(e.target.value))} />
            </Field>
          </div>
        ) : null}
        {offer.type === "voucher" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("editor.voucherValue")}>
              <Input required type="number" min="1" step="0.01" value={euros(offer.voucherValueCents)} onChange={(e) => set("voucherValueCents", toCents(e.target.value))} />
            </Field>
            <Field label={t("editor.minOrder")}>
              <Input type="number" min="0" step="0.01" value={euros(offer.minOrderCents)} onChange={(e) => set("minOrderCents", toCents(e.target.value))} />
            </Field>
          </div>
        ) : null}
      </Card>

      <Card className="space-y-5 p-6">
        <h2 className="text-lg font-bold text-ink">{t("editor.redirect")}</h2>
        <Field label={t("editor.url")} hint={t("editor.urlHint")}>
          <Input required type="url" value={offer.destinationUrl} onChange={(e) => set("destinationUrl", e.target.value)} placeholder="https://" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("editor.codeMode")}>
            <Select value={offer.codeMode} onChange={(e) => set("codeMode", e.target.value as CodeMode)}>
              <option value="shared">{t("editor.modes.shared")}</option>
              <option value="unique_pool">{t("editor.modes.unique_pool")}</option>
              <option value="none">{t("editor.modes.none")}</option>
            </Select>
          </Field>
          {offer.codeMode === "shared" ? (
            <Field label={t("editor.sharedCode")}>
              <Input required value={offer.sharedCode ?? ""} onChange={(e) => set("sharedCode", e.target.value.toUpperCase())} className="font-mono tracking-widest" />
            </Field>
          ) : offer.codeMode === "unique_pool" ? (
            <p className="self-end rounded-2xl bg-navy-50 p-3 text-sm text-muted">{t("editor.poolHint", { count: offer.pool.length })}</p>
          ) : null}
        </div>
        <Toggle checked={offer.autoApply} onChange={(v) => set("autoApply", v)} label={t("editor.autoApply")} />
      </Card>

      <Card className="space-y-5 p-6">
        <h2 className="text-lg font-bold text-ink">{t("editor.audience")}</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label={t("editor.tier")}>
            <Select value={offer.minTier} onChange={(e) => set("minTier", e.target.value as "starter" | "vip")}>
              <option value="starter">{t("offers.allTiers")}</option>
              <option value="vip">{t("offers.vipOnly")}</option>
            </Select>
          </Field>
          <Field label={t("editor.limit")}>
            <Input required type="number" min="1" max="20" value={offer.perMemberLimit} onChange={(e) => set("perMemberLimit", Number(e.target.value) || 1)} />
          </Field>
          <Field label={t("editor.endsAt")}>
            <Input type="date" value={offer.endsAt?.slice(0, 10) ?? ""} onChange={(e) => set("endsAt", e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
          </Field>
        </div>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="accent" size="lg">
          <Send className="size-4.5" />
          {existing && existing.status !== "draft" && existing.status !== "rejected" ? t("editor.save") : t("offers.submit")}
        </Button>
        {!existing || existing.status === "draft" ? (
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              if (!offer.title.el) return toast(t("editor.needTitle"));
              save("draft");
            }}
          >
            {t("editor.saveDraft")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function OfferCodesScreen({ id }: { id: string }) {
  const t = useTranslations("supplier");
  const locale = useLocale();
  const toast = useToast();
  const { offers, claims, importCodes, markRedeemed, mySupplierId } = useStore();
  const offer = offers.find((o) => o.id === id && o.supplierId === mySupplierId);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ inserted: number; duplicates: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!offer) return <NotFoundState backHref="/supplier/offers" />;

  const assigned = claims.filter((c) => c.offerId === offer.id);
  const parse = (raw: string) => raw.split(/[\n,;\t]+/).map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setText(await file.text());
    e.target.value = "";
  };

  const onImport = async () => {
    try {
      const res = await importCodes(offer.id, parse(text));
      setResult(res);
      setText("");
      toast(t("codes.imported", { count: res.inserted }));
    } catch {
      toast(t("codes.importFailed"));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("codes.title")}</h1>
        <p className="mt-1 text-muted">{tr(offer.title, locale)}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Stat icon={Ticket} label={t("codes.available")} value={String(offer.pool.length)} />
        <Stat icon={UserRound} label={t("codes.assigned")} value={String(offer.stats.claims)} />
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="text-lg font-bold text-ink">{t("codes.import")}</h2>
        <p className="text-sm text-muted">{t("codes.importLead")}</p>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={"CODE-0001\nCODE-0002\nCODE-0003"} className="font-mono" />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="accent" onClick={() => void onImport()} disabled={parse(text).length === 0}>
            {t("codes.importCta", { count: parse(text).length })}
          </Button>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" onChange={onFile} className="hidden" />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <FileUp className="size-4" />
            {t("codes.upload")}
          </Button>
        </div>
        {result ? (
          <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
            {t("codes.result", { inserted: result.inserted, duplicates: result.duplicates })}
          </p>
        ) : null}
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-bold text-ink">{t("codes.redemptions")}</h2>
        <p className="mt-1 text-sm text-muted">{t("codes.redemptionsLead")}</p>
        {assigned.length > 0 ? (
          <ul className="mt-4 divide-y divide-line">
            {assigned.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-mono font-bold tracking-wider text-ink">{c.code}</p>
                  <p className="text-xs text-muted">{t("codes.assignedOn", { date: formatDate(c.claimedAt, locale) })}</p>
                </div>
                {c.status === "redeemed" ? (
                  <Badge tone="emerald">
                    <CircleCheckBig className="size-3.5" />
                    {t("codes.redeemed")}
                  </Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => markRedeemed(c.id)}>
                    {t("codes.markRedeemed")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-navy-50 p-4 text-sm text-muted">{t("codes.noAssigned")}</p>
        )}
      </Card>
    </div>
  );
}

export function SupplierAnalyticsScreen() {
  const t = useTranslations("supplier");
  const locale = useLocale();
  const { offers } = useMySupplier();
  const live = offers.filter((o) => o.stats.views > 0).sort((a, b) => b.stats.claims - a.stats.claims);
  const maxViews = Math.max(1, ...live.map((o) => o.stats.views));

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("analytics.title")}</h1>
      <p className="mt-1 text-muted">{t("analytics.lead")}</p>
      <ul className="mt-6 space-y-4">
        {live.map((o) => (
          <li key={o.id}>
            <Card className="p-5">
              <p className="font-bold text-ink">{tr(o.title, locale)}</p>
              <div className="mt-4 space-y-3 text-sm">
                {(
                  [
                    ["views", o.stats.views, "h-full rounded-full bg-navy-600"],
                    ["claims", o.stats.claims, "h-full rounded-full bg-emerald-500"],
                    ["clicks", o.stats.clicks, "h-full rounded-full bg-gold-600"],
                  ] as const
                ).map(([key, value, cls]) => (
                  <div key={key} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3">
                    <span className="text-muted">{t(`stats.${key}`)}</span>
                    <Bar value={value} max={maxViews} className={cls} />
                    <span className="text-right font-bold text-ink">{value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">
                {t("stats.claimRate", { rate: pct(o.stats.claims, o.stats.views) })} · {t("stats.clickRate", { rate: pct(o.stats.clicks, o.stats.claims) })}
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SupplierProfileScreen() {
  const t = useTranslations("supplier");
  const locale = useLocale();
  const toast = useToast();
  const { supplier } = useMySupplier();
  const { saveSupplier } = useStore();
  const [draft, setDraft] = useState<Supplier>(supplier);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveSupplier(draft);
    toast(t("profile.saved"));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("profile.title")}</h1>
      <Card className="space-y-5 p-6">
        <div className="flex items-center gap-4">
          <SupplierLogo initials={draft.initials} hue={draft.hue} className="size-16 text-lg" />
          <Field label={t("profile.logo")} className="flex-1">
            <Input type="file" accept="image/*" className="py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-xs file:font-semibold" />
          </Field>
        </div>
        <Field label={t("profile.name")}>
          <Input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </Field>
        <I18nField label={t("profile.description")} value={draft.description} onChange={(v) => setDraft({ ...draft, description: v })} multiline required />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("profile.eshop")}>
            <Input required type="url" value={draft.eshopUrl} onChange={(e) => setDraft({ ...draft, eshopUrl: e.target.value })} />
          </Field>
          <Field label={t("profile.category")}>
            <Select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{tr(c.name, locale)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("profile.email")}>
            <Input required type="email" value={draft.contactEmail} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} />
          </Field>
          <Field label={t("profile.couponParam")} hint={t("profile.couponParamHint")}>
            <Input value={draft.couponQueryParam ?? ""} onChange={(e) => setDraft({ ...draft, couponQueryParam: e.target.value || undefined })} placeholder="coupon" className="font-mono" />
          </Field>
        </div>
        <Button type="submit">{t("profile.save")}</Button>
      </Card>
    </form>
  );
}

export function SupplierRegisterScreen() {
  const t = useTranslations("supplier");
  const locale = useLocale();
  const router = useRouter();
  const { registerSupplier, live, user } = useStore();
  const [name, setName] = useState("");
  const [eshopUrl, setEshopUrl] = useState("");
  const [email, setEmail] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0].id);
  const [description, setDescription] = useState({ el: "", en: "" });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const category = categories.find((c) => c.id === categoryId);
    registerSupplier({
      id: uid("s"),
      slug: slugify(name),
      name,
      description,
      eshopUrl,
      categoryId,
      contactEmail: email,
      status: "pending",
      isFeatured: false,
      initials: name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?",
      hue: category?.hue ?? 205,
      createdAt: new Date().toISOString(),
    });
    router.push("/supplier/pending");
  };

  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 py-12">
      <Link href="/" className="mx-auto block w-fit">
        <Brand />
      </Link>
      <Card className="mt-8 p-7">
        <h1 className="text-2xl font-extrabold text-navy-900">{t("register.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("register.lead")}</p>
        {live && !user ? (
          <div className="mt-6 rounded-2xl bg-navy-50 p-4 text-sm text-muted">
            <p>{t("register.loginRequired")}</p>
            <Link href="/login" className={buttonClass("primary", "md", "mt-3")}>
              {t("register.login")}
            </Link>
          </div>
        ) : null}
        <form onSubmit={onSubmit} className={live && !user ? "hidden" : "mt-6 space-y-5"}>
          <Field label={t("profile.name")}>
            <Input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" />
          </Field>
          <Field label={t("profile.eshop")}>
            <Input required type="url" value={eshopUrl} onChange={(e) => setEshopUrl(e.target.value)} placeholder="https://" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("profile.email")}>
              <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label={t("profile.category")}>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{tr(c.name, locale)}</option>
                ))}
              </Select>
            </Field>
          </div>
          <I18nField label={t("profile.description")} value={description} onChange={(v) => setDescription({ el: v.el, en: v.en ?? "" })} multiline required />
          <Button type="submit" variant="accent" size="lg" className="w-full">
            {t("register.submit")}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function SupplierPendingScreen() {
  const t = useTranslations("supplier");
  const { suppliers, pendingSupplierId, live } = useStore();
  const supplier = suppliers.find((s) => s.id === pendingSupplierId);
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <Clock className="size-10" />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-navy-900">{t("pending.title")}</h1>
      <p className="mt-3 text-muted">{t("pending.lead", { name: supplier?.name ?? "" })}</p>
      {supplier ? (
        <Badge tone={supplier.status === "approved" ? "emerald" : supplier.status === "rejected" ? "red" : "amber"} className="mt-5 px-4 py-2 text-sm">
          {t(`pending.status.${supplier.status}`)}
        </Badge>
      ) : null}
      {live ? null : <p className="mt-6 rounded-2xl bg-navy-50 p-4 text-sm text-muted">{t("pending.demo")}</p>}
      <Link href="/" className={buttonClass("outline", "md", "mt-6")}>
        {t("pending.home")}
      </Link>
    </div>
  );
}
