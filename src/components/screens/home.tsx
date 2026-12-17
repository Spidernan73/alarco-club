"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BadgeCheck, Droplets, KeyRound, MousePointerClick, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { categories } from "@/lib/mock-data";
import { usePublicOffers, useStore } from "@/lib/store";
import { tr } from "@/lib/utils";
import { Container } from "@/components/layout/page-shell";
import { CategoryIcon } from "@/components/offers/category-icon";
import { OfferGrid } from "@/components/offers/offer-card";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { ValueCounter } from "@/components/offers/value-counter";
import { PackageCard } from "@/components/packages/package-card";
import { ProductImage } from "@/components/packages/product-art";
import { buttonClass } from "@/components/ui/button";

export function HomeScreen() {
  const t = useTranslations("home");
  const locale = useLocale();
  const { packages, suppliers, role } = useStore();
  const offers = usePublicOffers();
  const featured = offers.filter((o) => o.isFeatured).slice(0, 6);
  const activePackages = packages.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const partners = suppliers.filter((s) => s.status === "approved");
  const isMember = role === "starter" || role === "vip";

  const steps = [
    { icon: Droplets, title: t("steps.one.title"), text: t("steps.one.text") },
    { icon: KeyRound, title: t("steps.two.title"), text: t("steps.two.text") },
    { icon: MousePointerClick, title: t("steps.three.title"), text: t("steps.three.text") },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute -top-40 -right-40 size-[32rem] rounded-full bg-emerald-600/20 blur-3xl" aria-hidden />
        <div className="absolute -bottom-52 -left-32 size-[28rem] rounded-full bg-navy-600/40 blur-3xl" aria-hidden />
        <Container className="relative grid gap-8 py-12 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-12">
          <div className="relative mx-auto flex h-64 w-full items-end justify-center sm:h-96 lg:h-[30rem]">
            <div className="absolute inset-x-6 top-10 bottom-0 rounded-full bg-gradient-to-b from-white/15 to-transparent blur-2xl" aria-hidden />
            <ProductImage product="filter" alt={t("filter.alt")} priority className="relative" sizes="(min-width: 1024px) 340px, 220px" />
            <p className="absolute top-2 left-0 rounded-full border border-white/15 bg-navy-900/70 px-3.5 py-1.5 text-xs font-bold tracking-wider text-white uppercase backdrop-blur sm:left-6">
              VITA by Alarco
            </p>
          </div>

          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-bold tracking-wider text-emerald-500 uppercase">
              <ShieldCheck className="size-4" />
              {t("eyebrow")}
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
              {t("title")}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">{t("lead")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={isMember ? "/offers" : "/join"} className={buttonClass("accent", "lg")}>
                {isMember ? t("ctaMember") : t("cta")}
                <ArrowRight className="size-5" />
              </Link>
              <Link
                href="/offers"
                className={buttonClass("outline", "lg", "border-white/25 bg-transparent text-white hover:border-white hover:text-white")}
              >
                {t("browse")}
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Categories */}
      <Container className="-mt-7 relative">
        <div className="flex gap-3 overflow-x-auto rounded-3xl border border-line bg-surface p-3 shadow-card [scrollbar-width:none]">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              className="flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-navy-50"
            >
              <CategoryIcon name={c.icon} className="size-4.5 text-emerald-600" />
              {tr(c.name, locale)}
            </Link>
          ))}
        </div>
      </Container>

      {/* The filter: the product that opens the club */}
      <Container className="mt-16">
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-line bg-surface p-7 shadow-card sm:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="relative flex h-72 items-end justify-center gap-6 rounded-3xl bg-gradient-to-b from-navy-50 to-paper px-6 pb-4 sm:h-80">
            <ProductImage product="filter" alt={t("filter.alt")} className="h-64 shrink-0 sm:h-72" sizes="240px" />
            <ProductImage product="camera" alt={t("filter.cameraAlt")} className="h-36 shrink-0 sm:h-40" sizes="160px" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-emerald-700 uppercase">{t("filter.eyebrow")}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">{t("filter.title")}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t("filter.text")}</p>
            <ul className="mt-5 space-y-2.5 text-sm text-ink">
              {(["one", "two", "three"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {t(`filter.points.${key}`)}
                </li>
              ))}
            </ul>
            <Link href="/join" className={buttonClass("primary", "lg", "mt-7")}>
              {t("filter.cta")}
              <ArrowRight className="size-5" />
            </Link>
          </div>
        </div>
      </Container>

      {/* Value counter: one row on wide screens */}
      <Container className="mt-8">
        <div className="flex flex-col gap-5 rounded-[2rem] bg-navy-900 px-7 py-6 text-white shadow-card lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-10">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg font-semibold">
            <span className="text-white/70">{t("counter.over")}</span>
            <span className="text-4xl font-extrabold tracking-tight text-emerald-500 sm:text-5xl">
              <ValueCounter />
            </span>
            <span>{t("counter.label")}</span>
          </p>
          <dl className="grid shrink-0 grid-cols-3 gap-6 border-t border-white/10 pt-5 text-center lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <dd className="text-2xl font-extrabold">{offers.length}</dd>
              <dt className="text-xs text-white/60">{t("counter.offers")}</dt>
            </div>
            <div>
              <dd className="text-2xl font-extrabold">{partners.length}</dd>
              <dt className="text-xs text-white/60">{t("counter.partners")}</dt>
            </div>
            <div>
              <dd className="text-2xl font-extrabold">{categories.length}</dd>
              <dt className="text-xs text-white/60">{t("counter.categories")}</dt>
            </div>
          </dl>
        </div>
      </Container>

      {/* Featured offers */}
      <Container className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              {t("featured.title")}
            </h2>
            <p className="mt-1 text-muted">{t("featured.lead")}</p>
          </div>
          <Link href="/offers" className="hidden shrink-0 items-center gap-1 text-sm font-bold text-navy-700 hover:underline sm:flex">
            {t("featured.all")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-7">
          <OfferGrid offers={featured} />
        </div>
      </Container>

      {/* How it works */}
      <Container className="mt-20">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
          {t("steps.title")}
        </h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={i} className="rounded-3xl border border-line bg-surface p-7 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <step.icon className="size-5" />
                </span>
                <span className="text-sm font-extrabold text-muted">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </Container>

      {/* Packages */}
      {!isMember ? (
        <Container className="mt-20">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              {t("packages.title")}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-muted">{t("packages.lead")}</p>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {activePackages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        </Container>
      ) : null}

      {/* Partners */}
      <Container className="mt-20">
        <div className="rounded-[2rem] border border-line bg-surface p-8 shadow-card sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy-900">
              <BadgeCheck className="size-6 text-emerald-600" />
              {t("partners.title")}
            </h2>
            <Link href="/suppliers" className="text-sm font-bold text-navy-700 hover:underline">
              {t("partners.all")}
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {partners.slice(0, 8).map((s) => (
              <li key={s.id}>
                <Link
                  href={`/suppliers/${s.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-line p-3 transition-colors hover:border-navy-600"
                >
                  <SupplierLogo initials={s.initials} hue={s.hue} className="size-10" />
                  <span className="truncate text-sm font-bold text-ink">{s.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </>
  );
}
