"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lock, Search, SearchX } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { categories } from "@/lib/mock-data";
import { usePublicOffers, useStore } from "@/lib/store";
import type { OfferType } from "@/lib/types";
import { cn, tr } from "@/lib/utils";
import { Container, PageHeading } from "@/components/layout/page-shell";
import { OfferGrid } from "@/components/offers/offer-card";
import { ValueCounter } from "@/components/offers/value-counter";
import { buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";

type Sort = "featured" | "savings" | "ending" | "newest";

export function OffersScreen({
  initialCategory,
  initialQuery = "",
}: {
  initialCategory?: string;
  initialQuery?: string;
}) {
  const t = useTranslations("offers");
  const to = useTranslations("offer");
  const locale = useLocale();
  const { suppliers, role } = useStore();
  const all = usePublicOffers();

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [type, setType] = useState<OfferType | "all">("all");
  const [tier, setTier] = useState<"all" | "starter" | "vip">("all");
  const [sort, setSort] = useState<Sort>("featured");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter((o) => {
      if (category !== "all" && o.categoryId !== category) return false;
      if (type !== "all" && o.type !== type) return false;
      if (tier !== "all" && o.minTier !== tier) return false;
      if (!q) return true;
      const supplier = suppliers.find((s) => s.id === o.supplierId)?.name ?? "";
      return [o.title.el, o.title.en, o.summary.el, o.summary.en, supplier]
        .filter(Boolean)
        .some((text) => text!.toLowerCase().includes(q));
    });
    const by: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      featured: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.stats.claims - a.stats.claims,
      savings: (a, b) => b.estSavingsCents - a.estSavingsCents,
      ending: (a, b) => (a.endsAt ?? "9").localeCompare(b.endsAt ?? "9"),
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    };
    return [...list].sort(by[sort]);
  }, [all, suppliers, query, category, type, tier, sort]);

  const activeCategory = categories.find((c) => c.id === category);
  const showTeaser = role === "guest";

  return (
    <Container className="py-10">
      <PageHeading
        eyebrow={t("eyebrow")}
        title={activeCategory ? tr(activeCategory.name, locale) : t("title")}
        lead={t("lead")}
      />

      {showTeaser ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy-900 p-5 text-white sm:p-6">
          <p className="flex items-center gap-3 text-sm font-medium sm:text-base">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10">
              <Lock className="size-5 text-emerald-500" />
            </span>
            <span>
              {t("teaser.before")}{" "}
              <ValueCounter className="font-extrabold text-emerald-500" /> {t("teaser.after")}
            </span>
          </p>
          <Link href="/join" className={buttonClass("accent", "md")}>
            {t("teaser.cta")}
          </Link>
        </div>
      ) : null}

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            aria-label={t("search")}
            className="pl-10"
          />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value as OfferType | "all")} aria-label={t("filters.type")}>
          <option value="all">{t("filters.allTypes")}</option>
          <option value="product">{to("types.product")}</option>
          <option value="store_coupon">{to("types.store_coupon")}</option>
          <option value="voucher">{to("types.voucher")}</option>
        </Select>
        <Select value={tier} onChange={(e) => setTier(e.target.value as "all" | "starter" | "vip")} aria-label={t("filters.tier")}>
          <option value="all">{t("filters.allTiers")}</option>
          <option value="starter">{t("filters.starter")}</option>
          <option value="vip">{t("filters.vip")}</option>
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t("filters.sort")}>
          <option value="featured">{t("sort.featured")}</option>
          <option value="savings">{t("sort.savings")}</option>
          <option value="ending">{t("sort.ending")}</option>
          <option value="newest">{t("sort.newest")}</option>
        </Select>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[{ id: "all", name: { el: t("filters.allCategories"), en: t("filters.allCategories") } }, ...categories].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              category === c.id
                ? "border-navy-800 bg-navy-800 text-white"
                : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {tr(c.name, locale)}
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm font-semibold text-muted">{t("count", { count: results.length })}</p>

      {results.length > 0 ? (
        <div className="mt-4">
          <OfferGrid offers={results} />
        </div>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-line p-12 text-center">
          <SearchX className="mx-auto size-10 text-muted" />
          <p className="mt-3 font-bold text-ink">{t("empty.title")}</p>
          <p className="mt-1 text-sm text-muted">{t("empty.text")}</p>
        </div>
      )}
    </Container>
  );
}
