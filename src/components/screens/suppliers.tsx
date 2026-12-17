"use client";

import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { categories } from "@/lib/mock-data";
import { usePublicOffers, useStore } from "@/lib/store";
import { tr } from "@/lib/utils";
import { Container, PageHeading } from "@/components/layout/page-shell";
import { OfferGrid } from "@/components/offers/offer-card";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { Badge } from "@/components/ui/badge";
import { NotFoundState } from "@/components/ui/states";

export function SuppliersScreen() {
  const t = useTranslations("suppliers");
  const locale = useLocale();
  const { suppliers } = useStore();
  const offers = usePublicOffers();
  const approved = suppliers.filter((s) => s.status === "approved");

  return (
    <Container className="py-10">
      <PageHeading eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {approved.map((s) => {
          const count = offers.filter((o) => o.supplierId === s.id).length;
          const category = categories.find((c) => c.id === s.categoryId);
          return (
            <li key={s.id}>
              <Link
                href={`/suppliers/${s.slug}`}
                className="flex h-full flex-col rounded-3xl border border-line bg-surface p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="flex items-center gap-4">
                  <SupplierLogo initials={s.initials} hue={s.hue} className="size-14 text-base" />
                  <div>
                    <h2 className="text-lg font-bold text-ink">{s.name}</h2>
                    <p className="text-sm text-muted">{category ? tr(category.name, locale) : ""}</p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">
                  {tr(s.description, locale)}
                </p>
                <div className="mt-auto pt-5">
                  <Badge tone="emerald">{t("offersCount", { count })}</Badge>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}

export function SupplierDetailScreen({ slug }: { slug: string }) {
  const t = useTranslations("suppliers");
  const locale = useLocale();
  const { suppliers } = useStore();
  const offers = usePublicOffers();
  const supplier = suppliers.find((s) => s.slug === slug && s.status === "approved");
  if (!supplier) return <NotFoundState backHref="/suppliers" />;

  const mine = offers.filter((o) => o.supplierId === supplier.id);
  const category = categories.find((c) => c.id === supplier.categoryId);

  return (
    <Container className="py-8">
      <Link href="/suppliers" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" />
        {t("back")}
      </Link>
      <div className="mt-5 rounded-[2rem] border border-line bg-surface p-7 shadow-card sm:p-10">
        <div className="flex flex-wrap items-center gap-5">
          <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-20 rounded-3xl text-xl" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">{supplier.name}</h1>
            <p className="mt-1 text-muted">{category ? tr(category.name, locale) : ""}</p>
          </div>
        </div>
        <p className="mt-6 max-w-2xl leading-relaxed text-muted">{tr(supplier.description, locale)}</p>
      </div>
      <h2 className="mt-12 mb-6 text-2xl font-extrabold tracking-tight text-navy-900">
        {t("offersTitle", { count: mine.length })}
      </h2>
      <OfferGrid offers={mine} />
    </Container>
  );
}
