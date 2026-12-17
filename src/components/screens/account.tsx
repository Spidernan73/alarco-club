"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight, CalendarClock, Check, Copy, Crown, Droplets, ExternalLink, Heart, LayoutGrid,
  PiggyBank, RefreshCw, Settings, Wallet,
} from "lucide-react";
import { getPathname, Link, usePathname, useRouter } from "@/i18n/navigation";
import { usePublicOffers, useStore } from "@/lib/store";
import type { Claim, ClaimStatus } from "@/lib/types";
import { cn, daysUntil, formatDate, formatMoney, tr } from "@/lib/utils";
import { SectionLayout, SectionNav } from "@/components/layout/section-nav";
import { OfferGrid } from "@/components/offers/offer-card";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { PackageCard } from "@/components/packages/package-card";
import { JoinFormScreen } from "@/components/screens/join";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Toggle } from "@/components/ui/form";
import { RequireRole } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

export function AccountLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("account");
  const { claims, favorites } = useStore();
  return (
    <RequireRole roles={["starter", "vip"]} allowSignedIn>
      <SectionLayout
        nav={
          <SectionNav
            title={t("nav.title")}
            items={[
              { href: "/account", label: t("nav.overview"), icon: LayoutGrid, exact: true },
              { href: "/account/wallet", label: t("nav.wallet"), icon: Wallet, badge: claims.filter((c) => c.status === "active").length },
              { href: "/account/favorites", label: t("nav.favorites"), icon: Heart, badge: favorites.length },
              { href: "/account/membership", label: t("nav.membership"), icon: Droplets },
              { href: "/account/settings", label: t("nav.settings"), icon: Settings },
            ]}
          />
        }
      >
        {children}
      </SectionLayout>
    </RequireRole>
  );
}

function useSavings() {
  const { claims } = useStore();
  return claims.reduce((sum, c) => sum + c.estSavingsCents, 0);
}

function MembershipCard() {
  const t = useTranslations("account");
  const locale = useLocale();
  const { membership, packages, tier } = useStore();
  if (!membership) return null;
  const pkg = packages.find((p) => p.id === membership.packageId);
  const days = daysUntil(membership.endsAt);
  const total = Math.max(1, Math.round((new Date(membership.endsAt).getTime() - new Date(membership.startsAt).getTime()) / 86_400_000));
  const progress = Math.min(100, Math.max(4, ((total - days) / total) * 100));
  const vip = tier === "vip";

  return (
    <div className={cn("relative overflow-hidden rounded-[2rem] p-7 text-white shadow-lift", vip ? "bg-navy-900" : "bg-navy-700")}>
      <div className="absolute -top-24 -right-16 size-64 rounded-full bg-emerald-500/20 blur-3xl" aria-hidden />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase">{t("membership.active")}</p>
            <p className="mt-1 flex items-center gap-2 text-3xl font-extrabold">
              {vip ? <Crown className="size-7 text-gold-100" /> : null}
              {pkg ? tr(pkg.name, locale) : tier?.toUpperCase()}
            </p>
          </div>
          <Badge tone={vip ? "gold" : "emerald"}>{vip ? t("membership.tierVip") : t("membership.tierStarter")}</Badge>
        </div>

        <div className="mt-7">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white/70">
              <CalendarClock className="size-4" />
              {t("membership.nextChange")}
            </span>
            <span className="font-bold">{formatDate(membership.endsAt, locale)}</span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-sm text-white/70">{t("membership.daysLeft", { days: Math.max(0, days) })}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          {!vip ? (
            <Link href="/account/membership/upgrade" className={buttonClass("accent", "md")}>
              <Crown className="size-4" />
              {t("membership.upgrade")}
            </Link>
          ) : null}
          {days <= 30 ? (
            <Link
              href="/account/membership/renew"
              className={buttonClass("outline", "md", "border-white/25 bg-transparent text-white hover:border-white hover:text-white")}
            >
              <RefreshCw className="size-4" />
              {t("membership.renew")}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function AccountOverviewScreen() {
  const t = useTranslations("account");
  const locale = useLocale();
  const { claims, favorites, tier } = useStore();
  const offers = usePublicOffers();
  const savings = useSavings();
  const active = claims.filter((c) => c.status === "active");
  const lockedCount = offers.filter((o) => o.minTier === "vip").length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("overview.title")}</h1>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <MembershipCard />
        <Card className="flex flex-col justify-between p-7">
          <div>
            <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <PiggyBank className="size-6" />
            </span>
            <p className="mt-5 text-sm font-semibold text-muted">{t("overview.savedTotal")}</p>
            <p className="text-5xl font-extrabold tracking-tight text-emerald-700">{formatMoney(savings, locale)}</p>
            <p className="mt-1 text-sm text-muted">{t("overview.savedFrom", { count: claims.length })}</p>
          </div>
          <Link href="/offers" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-navy-700 hover:underline">
            {t("overview.findMore")}
            <ArrowRight className="size-4" />
          </Link>
        </Card>
      </div>

      {tier === "starter" ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 border-gold-100 bg-gold-100/40 p-6">
          <p className="flex items-center gap-3 font-semibold text-ink">
            <Crown className="size-6 shrink-0 text-gold-600" />
            {t("overview.vipTeaser", { count: lockedCount })}
          </p>
          <Link href="/account/membership/upgrade" className={buttonClass("primary", "md")}>
            {t("membership.upgrade")}
          </Link>
        </Card>
      ) : null}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{t("overview.activeCodes")}</h2>
          <Link href="/account/wallet" className="text-sm font-bold text-navy-700 hover:underline">
            {t("overview.seeAll")}
          </Link>
        </div>
        {active.length > 0 ? (
          <ul className="space-y-3">
            {active.slice(0, 3).map((c) => (
              <ClaimRow key={c.id} claim={c} />
            ))}
          </ul>
        ) : (
          <EmptyCard text={t("wallet.empty")} cta={t("overview.findMore")} href="/offers" />
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{t("nav.favorites")}</h2>
          <Link href="/account/favorites" className="text-sm font-bold text-navy-700 hover:underline">
            {t("overview.seeAll")}
          </Link>
        </div>
        <OfferGrid offers={offers.filter((o) => favorites.includes(o.id)).slice(0, 3)} />
      </section>
    </div>
  );
}

function EmptyCard({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-line p-10 text-center">
      <p className="text-muted">{text}</p>
      <Link href={href} className={buttonClass("primary", "md", "mt-4")}>
        {cta}
      </Link>
    </div>
  );
}

const statusTone: Record<ClaimStatus, "emerald" | "neutral" | "amber"> = {
  active: "emerald",
  redeemed: "neutral",
  expired: "amber",
};

function ClaimRow({ claim }: { claim: Claim }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const toast = useToast();
  const { offers, suppliers } = useStore();
  const offer = offers.find((o) => o.id === claim.offerId);
  const supplier = suppliers.find((s) => s.id === offer?.supplierId);
  const [copied, setCopied] = useState(false);
  if (!offer) return null;

  const copy = () =>
    void navigator.clipboard
      .writeText(claim.code ?? "")
      .then(() => {
        setCopied(true);
        toast(t("wallet.copied"));
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});

  const inactive = claim.status !== "active";

  return (
    <li className={cn("rounded-3xl border border-line bg-surface p-5 shadow-card", inactive && "opacity-75")}>
      <div className="flex items-start gap-4">
        {supplier ? <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-12" /> : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone[claim.status]}>{t(`wallet.status.${claim.status}`)}</Badge>
            <span className="text-xs font-semibold text-muted">{supplier?.name}</span>
          </div>
          <Link href={`/offers/${offer.slug}`} className="mt-1.5 block truncate font-bold text-ink hover:underline">
            {tr(offer.title, locale)}
          </Link>
          <p className="mt-0.5 text-xs text-muted">
            {t("wallet.claimedOn", { date: formatDate(claim.claimedAt, locale) })}
            {claim.status === "redeemed" && claim.redeemedAt
              ? ` · ${t("wallet.redeemedOn", { date: formatDate(claim.redeemedAt, locale) })}`
              : claim.expiresAt
                ? ` · ${t(claim.status === "expired" ? "wallet.expiredOn" : "wallet.validUntil", { date: formatDate(claim.expiresAt, locale) })}`
                : ""}
          </p>
        </div>
        <p className="hidden shrink-0 text-right text-sm font-bold text-emerald-700 sm:block">
          +{formatMoney(claim.estSavingsCents, locale)}
        </p>
      </div>

      {claim.code ? (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={copy}
            disabled={inactive}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3",
              inactive ? "border-line bg-navy-50" : "border-emerald-500 bg-emerald-50",
            )}
            aria-label={t("wallet.copy")}
          >
            <span className={cn("truncate font-mono text-base font-bold tracking-widest", inactive ? "text-muted line-through" : "text-navy-900")}>
              {claim.code}
            </span>
            {copied ? <Check className="size-4.5 shrink-0 text-emerald-700" /> : <Copy className="size-4.5 shrink-0 text-emerald-700" />}
          </button>
          {!inactive ? (
            <a href={getPathname({ href: `/go/${claim.id}`, locale })} target="_blank" rel="noopener" className={buttonClass("primary", "md")}>
              {t("wallet.shop")}
              <ExternalLink className="size-4" />
            </a>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function WalletScreen() {
  const t = useTranslations("account");
  const locale = useLocale();
  const { claims } = useStore();
  const savings = useSavings();
  const [filter, setFilter] = useState<ClaimStatus | "all">("all");
  const list = filter === "all" ? claims : claims.filter((c) => c.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("wallet.title")}</h1>
          <p className="mt-1 text-muted">{t("wallet.lead")}</p>
        </div>
        <p className="rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
          {t("wallet.total")} <span className="text-lg font-extrabold">{formatMoney(savings, locale)}</span>
        </p>
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {(["all", "active", "redeemed", "expired"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
              filter === f ? "border-navy-800 bg-navy-800 text-white" : "border-line bg-surface text-muted",
            )}
          >
            {f === "all" ? t("wallet.all") : t(`wallet.status.${f}`)}
            <span className="ml-1.5 opacity-70">
              {f === "all" ? claims.length : claims.filter((c) => c.status === f).length}
            </span>
          </button>
        ))}
      </div>

      {list.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {list.map((c) => (
            <ClaimRow key={c.id} claim={c} />
          ))}
        </ul>
      ) : (
        <div className="mt-5">
          <EmptyCard text={t("wallet.empty")} cta={t("overview.findMore")} href="/offers" />
        </div>
      )}
      <p className="mt-6 text-xs text-muted">{t("wallet.redeemNote")}</p>
    </div>
  );
}

export function FavoritesScreen() {
  const t = useTranslations("account");
  const { favorites } = useStore();
  const offers = usePublicOffers().filter((o) => favorites.includes(o.id));
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("favorites.title")}</h1>
      <p className="mt-1 text-muted">{t("favorites.lead")}</p>
      <div className="mt-6">
        {offers.length > 0 ? (
          <OfferGrid offers={offers} />
        ) : (
          <EmptyCard text={t("favorites.empty")} cta={t("overview.findMore")} href="/offers" />
        )}
      </div>
    </div>
  );
}

export function MembershipScreen() {
  const t = useTranslations("account");
  const ta = useTranslations("applicationStatus");
  const locale = useLocale();
  const { membership, packages, applications } = useStore();
  const pkg = packages.find((p) => p.id === membership?.packageId);
  const mine = applications.filter((a) => a.isDemoUser);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("membership.title")}</h1>
      <MembershipCard />

      {pkg && membership ? (
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Droplets className="size-5 text-emerald-600" />
            {t("membership.filter")}
          </h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">{t("membership.model")}</dt>
              <dd className="font-semibold text-ink">{tr(pkg.filterModel, locale)}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("membership.installed")}</dt>
              <dd className="font-semibold text-ink">{formatDate(membership.startsAt, locale)}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("membership.nextChange")}</dt>
              <dd className="font-semibold text-ink">{formatDate(membership.endsAt, locale)}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("membership.cartridge")}</dt>
              <dd className="font-semibold text-ink">{t("membership.months", { count: pkg.cartridgeMonths })}</dd>
            </div>
          </dl>
          <p className="mt-5 rounded-2xl bg-navy-50 p-3.5 text-sm text-muted">{t("membership.reminder")}</p>
          <Link href="/account/membership/renew" className={buttonClass("outline", "md", "mt-4")}>
            <RefreshCw className="size-4" />
            {t("membership.renew")}
          </Link>
        </Card>
      ) : null}

      <Card className="p-6">
        <h2 className="text-lg font-bold text-ink">{t("membership.requests")}</h2>
        {mine.length > 0 ? (
          <ul className="mt-4 divide-y divide-line">
            {mine.map((a) => {
              const p = packages.find((x) => x.id === a.packageId);
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="font-semibold text-ink">
                      {p ? tr(p.name, locale) : ""} · {t(`membership.kind.${a.kind}`)}
                    </p>
                    <p className="text-xs text-muted">{formatDate(a.createdAt, locale)}</p>
                  </div>
                  <Badge tone={a.status === "installed" ? "emerald" : a.status === "scheduled" ? "navy" : "amber"}>
                    {ta(a.status)}
                  </Badge>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">{t("membership.noRequests")}</p>
        )}
      </Card>
    </div>
  );
}

export function UpgradeScreen({ selected }: { selected?: string }) {
  const t = useTranslations("account");
  const { packages, tier } = useStore();
  const pathname = usePathname();
  const vipPackages = packages.filter((p) => p.isActive && p.unlocksTier === "vip").sort((a, b) => a.sortOrder - b.sortOrder);

  if (selected) return <JoinFormScreen slug={selected} kind="upgrade" />;

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("upgrade.title")}</h1>
      <p className="mt-1 max-w-xl text-muted">{tier === "vip" ? t("upgrade.alreadyVip") : t("upgrade.lead")}</p>
      <div className="mt-8 grid gap-6 pt-3 md:grid-cols-2">
        {vipPackages.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} href={`${pathname}?package=${pkg.slug}`} cta={t("upgrade.cta")} />
        ))}
      </div>
    </div>
  );
}

export function RenewScreen() {
  const { membership, packages } = useStore();
  const pkg = packages.find((p) => p.id === membership?.packageId);
  if (!pkg) return null;
  return <JoinFormScreen slug={pkg.slug} kind="renewal" />;
}

export function SettingsScreen() {
  const t = useTranslations("account");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [offersNews, setOffersNews] = useState(true);
  const [reminders, setReminders] = useState(true);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{t("settings.title")}</h1>
      <Card className="space-y-5 p-6">
        <h2 className="text-lg font-bold text-ink">{t("settings.profile")}</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("settings.fullName")}>
            <Input defaultValue="Δήμητρα Αλεξίου" autoComplete="name" />
          </Field>
          <Field label={t("settings.phone")}>
            <Input defaultValue="694 000 0000" type="tel" autoComplete="tel" />
          </Field>
          <Field label="Email" hint={t("settings.emailHint")}>
            <Input type="email" placeholder="name@example.com" autoComplete="email" />
          </Field>
          <Field label={t("settings.language")}>
            <Select value={locale} onChange={(e) => router.replace(pathname, { locale: e.target.value as "el" | "en" })}>
              <option value="el">Ελληνικά</option>
              <option value="en">English</option>
            </Select>
          </Field>
        </div>
        <Button onClick={() => toast(t("settings.saved"))}>{t("settings.save")}</Button>
      </Card>
      <Card className="space-y-4 p-6">
        <h2 className="text-lg font-bold text-ink">{t("settings.notifications")}</h2>
        <Toggle checked={offersNews} onChange={setOffersNews} label={t("settings.offersNews")} />
        <Toggle checked={reminders} onChange={setReminders} label={t("settings.reminders")} />
      </Card>
    </div>
  );
}
