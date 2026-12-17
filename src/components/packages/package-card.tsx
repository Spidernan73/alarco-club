"use client";

import { useLocale, useTranslations } from "next-intl";
import { Check, Crown, Gift, Wrench } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { FilterPackage } from "@/lib/types";
import { cn, formatMoney, tr } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { ProductImage } from "./product-art";

export function PackageCard({
  pkg,
  href,
  cta,
}: {
  pkg: FilterPackage;
  href?: string;
  cta?: string;
}) {
  const t = useTranslations("packages");
  const products = pkg.products?.length ? pkg.products : (["filter"] as const);
  const locale = useLocale();
  const dark = pkg.isHighlighted;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-[2rem] border p-7 shadow-card",
        dark ? "border-navy-800 bg-navy-900 text-white shadow-lift" : "border-line bg-surface",
      )}
    >
      {dark ? (
        <Badge tone="emerald" className="absolute -top-3 left-7 bg-emerald-500 text-white">
          {t("popular")}
        </Badge>
      ) : null}

      <div
        className={cn(
          "relative mb-6 flex h-52 items-end justify-center gap-6 overflow-hidden rounded-3xl px-6 pb-3",
          dark ? "bg-white/[0.07]" : "bg-gradient-to-b from-navy-50 to-paper",
        )}
      >
        {products.map((product) => (
          <ProductImage
            key={product}
            product={product}
            alt={t(`products.${product}`)}
            className={product === "camera" ? "h-28 shrink-0" : "h-44 shrink-0"}
            sizes="200px"
          />
        ))}
      </div>
      <ul className="-mt-2 mb-4 flex flex-wrap gap-1.5">
        {products.map((product) => (
          <li
            key={product}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              dark ? "bg-white/10 text-white/90" : "bg-navy-50 text-navy-800",
            )}
          >
            {t(`products.${product}`)}
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-extrabold">{tr(pkg.name, locale)}</h3>
        <Badge tone={pkg.unlocksTier === "vip" ? "gold" : "neutral"}>
          {pkg.unlocksTier === "vip" ? <Crown className="size-3.5" /> : null}
          {t(`tier.${pkg.unlocksTier}`)}
        </Badge>
      </div>
      <p className={cn("mt-1 text-sm", dark ? "text-white/70" : "text-muted")}>
        {tr(pkg.tagline, locale)}
      </p>

      <div className="mt-6 flex items-baseline gap-2">
        <span className="text-5xl font-extrabold tracking-tight">
          {pkg.productPriceCents === 0 ? t("free") : formatMoney(pkg.productPriceCents, locale)}
        </span>
        {pkg.installationFeeCents > 0 ? (
          <span className={cn("text-sm font-semibold", dark ? "text-white/70" : "text-muted")}>
            + {formatMoney(pkg.installationFeeCents, locale)} {t("installation")}
          </span>
        ) : null}
      </div>
      <p className={cn("mt-2 text-sm font-semibold", dark ? "text-emerald-500" : "text-emerald-700")}>
        {t("accessDays", { days: pkg.accessDays })}
      </p>

      <p className={cn("mt-5 flex items-start gap-2 text-sm", dark ? "text-white/80" : "text-ink")}>
        <Wrench className="mt-0.5 size-4 shrink-0 opacity-70" />
        {tr(pkg.filterModel, locale)}
      </p>

      <ul className="mt-5 space-y-2.5 text-sm">
        {pkg.features.map((feature, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <Check className={cn("mt-0.5 size-4 shrink-0", dark ? "text-emerald-500" : "text-emerald-600")} />
            <span className={dark ? "text-white/90" : "text-ink"}>{tr(feature, locale)}</span>
          </li>
        ))}
      </ul>

      {pkg.welcomeGift ? (
        <p
          className={cn(
            "mt-5 flex items-start gap-2 rounded-2xl p-3 text-sm font-medium",
            dark ? "bg-white/10 text-white" : "bg-gold-100 text-gold-600",
          )}
        >
          <Gift className="mt-0.5 size-4 shrink-0" />
          {tr(pkg.welcomeGift, locale)}
        </p>
      ) : null}

      <div className="mt-auto pt-7">
        <Link
          href={href ?? `/join/${pkg.slug}`}
          className={buttonClass(dark ? "accent" : "primary", "lg", "w-full")}
        >
          {cta ?? t("choose")}
        </Link>
      </div>
    </div>
  );
}
