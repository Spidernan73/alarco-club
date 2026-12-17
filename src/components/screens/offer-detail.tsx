"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock, ChevronLeft, Crown, Heart, Lock, ShoppingBag, Ticket, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { categories } from "@/lib/mock-data";
import { savingsBadge } from "@/lib/offer-helpers";
import { usePublicOffers, useStore } from "@/lib/store";
import { cn, daysUntil, formatDate, formatMoney, tr } from "@/lib/utils";
import { Container } from "@/components/layout/page-shell";
import { ClaimPanel } from "@/components/offers/claim-panel";
import { OfferGrid } from "@/components/offers/offer-card";
import { OfferVisual, SupplierLogo } from "@/components/offers/offer-visual";
import { Badge } from "@/components/ui/badge";
import { NotFoundState } from "@/components/ui/states";

export function OfferDetailScreen({ slug }: { slug: string }) {
  const t = useTranslations("offerDetail");
  const to = useTranslations("offer");
  const locale = useLocale();
  const { offers, suppliers, canAccess, favorites, toggleFavorite, role, trackView, hydrated } = useStore();
  const publicOffers = usePublicOffers();
  const offer = offers.find((o) => o.slug === slug);
  const tracked = useRef(false);

  useEffect(() => {
    if (!hydrated || !offer || tracked.current) return;
    tracked.current = true;
    trackView(offer.id);
  }, [hydrated, offer, trackView]);

  const visible =
    offer &&
    (offer.status === "approved" || role === "admin" || role === "supplier");
  if (!offer || !visible) return <NotFoundState backHref="/offers" />;

  const supplier = suppliers.find((s) => s.id === offer.supplierId);
  const category = categories.find((c) => c.id === offer.categoryId);
  const locked = !canAccess(offer);
  const isMember = role === "starter" || role === "vip";
  const isFavorite = favorites.includes(offer.id);
  const related = publicOffers
    .filter((o) => o.id !== offer.id && (o.categoryId === offer.categoryId || o.supplierId === offer.supplierId))
    .slice(0, 3);
  const daysLeft = offer.endsAt ? daysUntil(offer.endsAt) : null;

  return (
    <Container className="py-8">
      <Link href="/offers" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" />
        {t("back")}
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="relative overflow-hidden rounded-[2rem] border border-line">
            <OfferVisual offer={offer} category={category} className="h-64 sm:h-80" />
            <div className="absolute top-4 left-4 flex gap-2">
              <Badge tone="navy" className="px-4 py-2 text-base font-extrabold">
                {savingsBadge(offer, locale, to("freeShipping"))}
              </Badge>
              {offer.minTier === "vip" ? (
                <Badge tone="gold" className="px-3 py-2">
                  <Crown className="size-4" />
                  VIP
                </Badge>
              ) : null}
            </div>
            {isMember ? (
              <button
                type="button"
                onClick={() => toggleFavorite(offer.id)}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? to("removeFavorite") : to("addFavorite")}
                className="absolute top-4 right-4 rounded-full bg-white/90 p-3 text-muted shadow-sm backdrop-blur"
              >
                <Heart className={cn("size-5", isFavorite && "fill-red-500 text-red-500")} />
              </button>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
            <Badge>{to(`types.${offer.type}`)}</Badge>
            {category ? (
              <Link href={`/categories/${category.slug}`} className="hover:text-ink">
                {tr(category.name, locale)}
              </Link>
            ) : null}
            {offer.status !== "approved" ? <Badge tone="amber">{t("notPublished")}</Badge> : null}
          </div>

          <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            {tr(offer.title, locale)}
          </h1>
          <p className="mt-3 text-lg text-muted">{tr(offer.summary, locale)}</p>

          {offer.type === "product" && offer.originalPriceCents ? (
            <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3 rounded-3xl border border-line bg-surface p-5">
              <div>
                <p className="text-xs font-bold text-muted uppercase">{t("originalPrice")}</p>
                <p className="text-xl font-bold text-muted line-through">
                  {formatMoney(offer.originalPriceCents, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-muted uppercase">{t("memberPrice")}</p>
                {locked ? (
                  <p className="flex items-center gap-2 text-3xl font-extrabold text-navy-800">
                    <span className="blur-[8px] select-none" aria-hidden>
                      00,00 €
                    </span>
                    <Lock className="size-5 text-muted" />
                    <span className="sr-only">{to("lockedPrice")}</span>
                  </p>
                ) : (
                  <p className="text-3xl font-extrabold text-emerald-700">
                    {formatMoney(offer.memberPriceCents ?? 0, locale)}
                  </p>
                )}
              </div>
              <Badge tone="emerald" className="mb-1 px-3 py-1.5 text-sm">
                {t("upTo", { percent: offer.discountPercent ?? 0 })}
              </Badge>
            </div>
          ) : null}

          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {offer.minOrderCents ? (
              <Fact icon={ShoppingBag} label={t("minOrder")} value={formatMoney(offer.minOrderCents, locale)} />
            ) : null}
            {offer.endsAt ? (
              <Fact
                icon={CalendarClock}
                label={t("validUntil")}
                value={`${formatDate(offer.endsAt, locale)}${daysLeft !== null && daysLeft <= 14 && daysLeft > 0 ? ` · ${t("daysLeft", { days: daysLeft })}` : ""}`}
              />
            ) : null}
            <Fact icon={Users} label={t("perMember")} value={t("perMemberValue", { count: offer.perMemberLimit })} />
            <Fact
              icon={Ticket}
              label={t("codeType")}
              value={offer.codeMode === "unique_pool" ? t("codeUnique") : offer.codeMode === "shared" ? t("codeShared") : t("codeNone")}
            />
          </dl>

          <section className="mt-8">
            <h2 className="text-lg font-bold text-ink">{t("about")}</h2>
            <p className="mt-2 leading-relaxed text-muted">{tr(offer.description, locale)}</p>
          </section>
          <section className="mt-6">
            <h2 className="text-lg font-bold text-ink">{t("terms")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{tr(offer.terms, locale)}</p>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <ClaimPanel offer={offer} />
          {supplier ? (
            <Link
              href={`/suppliers/${supplier.slug}`}
              className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-card transition-colors hover:border-navy-600"
            >
              <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-14 text-base" />
              <span>
                <span className="block text-xs font-bold text-muted uppercase">{t("by")}</span>
                <span className="block text-base font-bold text-ink">{supplier.name}</span>
                <span className="block text-sm text-navy-700">{t("allFromSupplier")}</span>
              </span>
            </Link>
          ) : null}
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-navy-900">{t("related")}</h2>
          <OfferGrid offers={related} />
        </section>
      ) : null}
    </Container>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      <Icon className="size-5 shrink-0 text-emerald-600" />
      <div>
        <dt className="text-xs font-semibold text-muted">{label}</dt>
        <dd className="text-sm font-bold text-ink">{value}</dd>
      </div>
    </div>
  );
}
