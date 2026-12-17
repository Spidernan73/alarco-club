"use client";

import { useLocale, useTranslations } from "next-intl";
import { Crown, Heart, Lock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { savingsBadge } from "@/lib/offer-helpers";
import { useStore } from "@/lib/store";
import type { Offer } from "@/lib/types";
import { cn, formatMoney, tr } from "@/lib/utils";
import { categories } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { OfferVisual, SupplierLogo } from "./offer-visual";

export function OfferCard({ offer }: { offer: Offer }) {
  const t = useTranslations("offer");
  const locale = useLocale();
  const { suppliers, favorites, toggleFavorite, canAccess, role } = useStore();
  const supplier = suppliers.find((s) => s.id === offer.supplierId);
  const category = categories.find((c) => c.id === offer.categoryId);
  const locked = !canAccess(offer);
  const isMember = role === "starter" || role === "vip";
  const isFavorite = favorites.includes(offer.id);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/offers/${offer.slug}`} className="absolute inset-0 z-10" aria-label={tr(offer.title, locale)} />

      <div className="relative">
        <OfferVisual offer={offer} category={category} className="h-40" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <Badge tone="navy" className="px-3 py-1.5 text-sm font-extrabold">
            {savingsBadge(offer, locale, t("freeShipping"))}
          </Badge>
          {offer.minTier === "vip" ? (
            <Badge tone="gold" className="py-1.5">
              <Crown className="size-3.5" />
              VIP
            </Badge>
          ) : null}
        </div>
        {isMember ? (
          <button
            type="button"
            onClick={() => toggleFavorite(offer.id)}
            aria-label={isFavorite ? t("removeFavorite") : t("addFavorite")}
            aria-pressed={isFavorite}
            className="absolute top-3 right-3 z-20 rounded-full bg-white/90 p-2 text-muted shadow-sm backdrop-blur transition-transform hover:scale-110"
          >
            <Heart className={cn("size-4.5", isFavorite && "fill-red-500 text-red-500")} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
          {supplier ? (
            <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-6 rounded-lg text-[9px]" />
          ) : null}
          <span className="truncate">{supplier?.name}</span>
          <span aria-hidden>·</span>
          <span>{t(`types.${offer.type}`)}</span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-base leading-snug font-bold text-ink">
          {tr(offer.title, locale)}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{tr(offer.summary, locale)}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          {offer.type === "product" && offer.originalPriceCents ? (
            <div>
              <p className="text-xs text-muted line-through">
                {formatMoney(offer.originalPriceCents, locale)}
              </p>
              {locked ? (
                <p className="flex items-center gap-1.5 text-lg font-extrabold text-navy-800">
                  <span className="blur-[5px] select-none" aria-hidden>
                    00,00 €
                  </span>
                  <span className="sr-only">{t("lockedPrice")}</span>
                </p>
              ) : (
                <p className="text-lg font-extrabold text-emerald-700">
                  {formatMoney(offer.memberPriceCents ?? 0, locale)}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-semibold text-emerald-700">
              {t("saveUpTo", { amount: formatMoney(offer.estSavingsCents, locale) })}
            </p>
          )}

          {locked ? (
            <Badge tone="neutral" className="py-1.5">
              <Lock className="size-3.5" />
              {offer.minTier === "vip" && role === "starter" ? t("vipOnly") : t("locked")}
            </Badge>
          ) : (
            <span className="text-sm font-bold text-navy-700 group-hover:underline">{t("view")}</span>
          )}
        </div>
      </div>
    </article>
  );
}

export function OfferGrid({ offers }: { offers: Offer[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {offers.map((offer) => (
        <OfferCard key={offer.id} offer={offer} />
      ))}
    </div>
  );
}
