"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarCheck, Check, ChevronLeft, ClipboardList, Crown, Eye, FolderTree, LayoutGrid, Package, Pencil,
  Percent, Plus, Settings, Sprout, Star, Store, Tag, Ticket, Users, Wrench, X,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { categories, funnel } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import type { ApplicationStatus, FilterApplication, FilterPackage, OfferStatus, SupplierStatus } from "@/lib/types";
import { cn, formatDate, formatMoney, slugify, tr, uid } from "@/lib/utils";
import { SectionLayout, SectionNav } from "@/components/layout/section-nav";
import { CategoryIcon } from "@/components/offers/category-icon";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { offerStatusTone } from "@/components/screens/supplier";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/form";
import { I18nField } from "@/components/ui/i18n-field";
import { Modal } from "@/components/ui/modal";
import { Bar, Stat } from "@/components/ui/stat";
import { NotFoundState, RequireRole } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("admin");
  const { applications, suppliers, offers } = useStore();
  return (
    <RequireRole roles={["admin"]}>
      <SectionLayout
        nav={
          <SectionNav
            title={t("nav.title")}
            items={[
              { href: "/admin", label: t("nav.dashboard"), icon: LayoutGrid, exact: true },
              { href: "/admin/applications", label: t("nav.applications"), icon: ClipboardList, badge: applications.filter((a) => a.status === "new").length },
              { href: "/admin/members", label: t("nav.members"), icon: Users },
              { href: "/admin/packages", label: t("nav.packages"), icon: Package },
              { href: "/admin/suppliers", label: t("nav.suppliers"), icon: Store, badge: suppliers.filter((s) => s.status === "pending").length },
              { href: "/admin/offers", label: t("nav.offers"), icon: Tag, badge: offers.filter((o) => o.status === "pending_review").length },
              { href: "/admin/categories", label: t("nav.categories"), icon: FolderTree },
              { href: "/admin/settings", label: t("nav.settings"), icon: Settings },
            ]}
          />
        }
      >
        {children}
      </SectionLayout>
    </RequireRole>
  );
}

function H1({ children, lead }: { children: React.ReactNode; lead?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{children}</h1>
      {lead ? <p className="mt-1 text-muted">{lead}</p> : null}
    </div>
  );
}

/* ----------------------------- Dashboard ----------------------------- */

export function AdminDashboardScreen() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { applications, packages, offers, suppliers } = useStore();
  const fmt = (n: number) => n.toLocaleString(locale === "en" ? "en-IE" : "el-GR");

  const installed = applications.filter((a) => a.status === "installed");
  const tierOf = (a: FilterApplication) => packages.find((p) => p.id === a.packageId)?.unlocksTier;
  // Seeded history plus whatever happens during the demo
  const starter = 742 + installed.filter((a) => tierOf(a) === "starter").length;
  const vip = 318 + installed.filter((a) => tierOf(a) === "vip").length;
  const totalApplications = funnel.applications + applications.length;
  const conversion = ((totalApplications / funnel.visitors) * 100).toFixed(1);

  const topOffers = [...offers].sort((a, b) => b.stats.claims - a.stats.claims).slice(0, 5);
  const bySupplier = suppliers
    .map((s) => ({
      supplier: s,
      claims: offers.filter((o) => o.supplierId === s.id).reduce((sum, o) => sum + o.stats.claims, 0),
    }))
    .filter((x) => x.claims > 0)
    .sort((a, b) => b.claims - a.claims)
    .slice(0, 5);
  const maxOffer = Math.max(1, ...topOffers.map((o) => o.stats.claims));
  const maxSupplier = Math.max(1, ...bySupplier.map((x) => x.claims));
  const totalInstalls = starter + vip;

  return (
    <div className="space-y-6">
      <H1 lead={t("dashboard.lead")}>{t("dashboard.title")}</H1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Wrench} label={t("dashboard.installs")} value={fmt(totalInstalls)} />
        <Stat icon={Percent} label={t("dashboard.conversion")} value={`${conversion}%`} hint={t("dashboard.conversionHint", { visitors: fmt(funnel.visitors), applications: fmt(totalApplications) })} />
        <Stat icon={ClipboardList} label={t("dashboard.open")} value={String(applications.filter((a) => a.status === "new" || a.status === "scheduled").length)} />
        <Stat icon={Ticket} label={t("dashboard.claims")} value={fmt(offers.reduce((s, o) => s + o.stats.claims, 0))} />
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-bold text-ink">{t("dashboard.split")}</h2>
        <div className="mt-5 flex h-4 overflow-hidden rounded-full">
          <div className="bg-navy-600" style={{ width: `${(starter / totalInstalls) * 100}%` }} />
          <div className="bg-gold-600" style={{ width: `${(vip / totalInstalls) * 100}%` }} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="flex items-center gap-2 font-semibold text-muted">
              <span className="size-2.5 rounded-full bg-navy-600" /> Starter
            </dt>
            <dd className="text-2xl font-extrabold text-navy-900">
              {fmt(starter)} <span className="text-sm font-semibold text-muted">{((starter / totalInstalls) * 100).toFixed(0)}%</span>
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 font-semibold text-muted">
              <span className="size-2.5 rounded-full bg-gold-600" /> VIP
            </dt>
            <dd className="text-2xl font-extrabold text-navy-900">
              {fmt(vip)} <span className="text-sm font-semibold text-muted">{((vip / totalInstalls) * 100).toFixed(0)}%</span>
            </dd>
          </div>
        </dl>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-bold text-ink">{t("dashboard.topOffers")}</h2>
          <ul className="mt-4 space-y-4">
            {topOffers.map((o) => (
              <li key={o.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-semibold text-ink">{tr(o.title, locale)}</span>
                  <span className="shrink-0 font-bold text-navy-800">{o.stats.claims}</span>
                </div>
                <Bar value={o.stats.claims} max={maxOffer} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-6">
          <h2 className="text-lg font-bold text-ink">{t("dashboard.topSuppliers")}</h2>
          <ul className="mt-4 space-y-4">
            {bySupplier.map(({ supplier, claims }) => (
              <li key={supplier.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-semibold text-ink">{supplier.name}</span>
                  <span className="shrink-0 font-bold text-navy-800">{claims}</span>
                </div>
                <Bar value={claims} max={maxSupplier} className="h-full rounded-full bg-navy-600" />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------- Applications --------------------------- */

const appTone: Record<ApplicationStatus, "amber" | "navy" | "emerald" | "neutral" | "red"> = {
  new: "amber",
  scheduled: "navy",
  installed: "emerald",
  expired: "neutral",
  cancelled: "red",
};

function ApplicationActions({ application }: { application: FilterApplication }) {
  const t = useTranslations("admin");
  const toast = useToast();
  const { setApplicationStatus } = useStore();
  const go = (status: ApplicationStatus, message: string) => {
    setApplicationStatus(application.id, status);
    toast(message);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {application.status === "new" ? (
        <Button size="sm" variant="primary" onClick={() => go("scheduled", t("applications.scheduledToast"))}>
          <CalendarCheck className="size-4" />
          {t("applications.schedule")}
        </Button>
      ) : null}
      {application.status === "new" || application.status === "scheduled" ? (
        <>
          <Button size="sm" variant="accent" onClick={() => go("installed", t("applications.installedToast"))}>
            <Check className="size-4" />
            {t("applications.markInstalled")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => go("cancelled", t("applications.cancelledToast"))}>
            {t("applications.cancel")}
          </Button>
        </>
      ) : null}
    </div>
  );
}

function ApplicationCard({ application }: { application: FilterApplication }) {
  const t = useTranslations("admin");
  const tj = useTranslations("join");
  const locale = useLocale();
  const { packages } = useStore();
  const pkg = packages.find((p) => p.id === application.packageId);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/admin/applications/${application.id}`} className="font-bold text-ink hover:underline">
          {application.fullName}
        </Link>
        {application.isDemoUser ? <Badge tone="emerald">{t("applications.yours")}</Badge> : null}
      </div>
      <p className="mt-0.5 text-sm text-muted">
        {application.city}, {application.region} · {application.phone}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge tone={pkg?.unlocksTier === "vip" ? "gold" : "neutral"}>{pkg ? tr(pkg.name, locale) : ""}</Badge>
        {application.kind !== "new" ? <Badge tone="navy">{t(`applications.kind.${application.kind}`)}</Badge> : null}
      </div>
      <p className="mt-2.5 text-xs text-muted">
        {application.status === "scheduled" && application.scheduledAt
          ? t("applications.appointment", { date: formatDate(application.scheduledAt, locale) })
          : application.status === "installed" && application.installedAt
            ? t("applications.installedOn", { date: formatDate(application.installedAt, locale) })
            : application.preferredDate
              ? t("applications.prefers", {
                  date: formatDate(application.preferredDate, locale),
                  slot: application.preferredSlot ? tj(`slots.${application.preferredSlot}.name`) : "",
                })
              : t("applications.received", { date: formatDate(application.createdAt, locale) })}
      </p>
      <div className="mt-3">
        <ApplicationActions application={application} />
      </div>
    </Card>
  );
}

export function AdminApplicationsScreen() {
  const t = useTranslations("admin");
  const ta = useTranslations("applicationStatus");
  const { applications } = useStore();
  const columns: ApplicationStatus[] = ["new", "scheduled", "installed"];
  const closed = applications.filter((a) => a.status === "cancelled" || a.status === "expired");

  return (
    <div className="space-y-6">
      <H1 lead={t("applications.lead")}>{t("applications.title")}</H1>
      <div className="grid gap-5 xl:grid-cols-3">
        {columns.map((status) => {
          const list = applications.filter((a) => a.status === status);
          return (
            <section key={status} className="rounded-3xl bg-navy-50/70 p-3">
              <h2 className="flex items-center justify-between px-2 py-2 text-sm font-bold text-ink">
                <span className="flex items-center gap-2">
                  <Badge tone={appTone[status]}>{ta(status)}</Badge>
                </span>
                <span className="text-muted">{list.length}</span>
              </h2>
              <div className="mt-1 space-y-3">
                {list.map((a) => (
                  <ApplicationCard key={a.id} application={a} />
                ))}
                {list.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted">{t("applications.empty")}</p> : null}
              </div>
            </section>
          );
        })}
      </div>
      {closed.length > 0 ? (
        <p className="text-sm text-muted">{t("applications.closed", { count: closed.length })}</p>
      ) : null}
    </div>
  );
}

export function AdminApplicationDetailScreen({ id }: { id: string }) {
  const t = useTranslations("admin");
  const ta = useTranslations("applicationStatus");
  const tj = useTranslations("join");
  const locale = useLocale();
  const { applications, packages } = useStore();
  const application = applications.find((a) => a.id === id);
  if (!application) return <NotFoundState backHref="/admin/applications" />;
  const pkg = packages.find((p) => p.id === application.packageId);
  const steps: ApplicationStatus[] = ["new", "scheduled", "installed"];
  const current = steps.indexOf(application.status);

  const rows: [string, string][] = [
    [t("applications.fields.phone"), application.phone],
    [t("applications.fields.area"), `${application.city}, ${application.region}`],
    [t("applications.fields.package"), pkg ? tr(pkg.name, locale) : ""],
    [t("applications.fields.amount"), formatMoney(application.priceCents + application.installationFeeCents, locale)],
    [
      t("applications.fields.preferred"),
      application.preferredDate
        ? `${formatDate(application.preferredDate, locale)}${application.preferredSlot ? ` · ${tj(`slots.${application.preferredSlot}.name`)} (${tj(`slots.${application.preferredSlot}.hours`)})` : ""}`
        : "—",
    ],
    [t("applications.fields.scheduled"), formatDate(application.scheduledAt, locale)],
    [t("applications.fields.installed"), formatDate(application.installedAt, locale)],
    [t("applications.fields.payment"), application.paymentMethod ? t(`applications.payment.${application.paymentMethod}`) : "—"],
    [t("applications.fields.created"), formatDate(application.createdAt, locale)],
  ];

  return (
    <div className="space-y-6">
      <Link href="/admin/applications" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" />
        {t("applications.title")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <H1>{application.fullName}</H1>
        <Badge tone={appTone[application.status]} className="px-3 py-1.5 text-sm">{ta(application.status)}</Badge>
      </div>

      <ol className="grid grid-cols-3 gap-2">
        {steps.map((s, i) => (
          <li
            key={s}
            className={cn(
              "rounded-2xl border p-3 text-center text-xs font-bold sm:text-sm",
              current >= i ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-line bg-surface text-muted",
            )}
          >
            {i + 1}. {ta(s)}
          </li>
        ))}
      </ol>

      <Card className="p-6">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 border-t border-line pt-5">
          <ApplicationActions application={application} />
          {application.status === "installed" ? (
            <p className="rounded-2xl bg-emerald-50 p-3.5 text-sm font-medium text-emerald-700">
              {t("applications.activated", { days: pkg?.accessDays ?? 0, tier: pkg?.unlocksTier.toUpperCase() ?? "" })}
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------ Members ------------------------------ */

export function AdminMembersScreen() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { applications, packages } = useStore();
  const members = applications.filter((a) => a.status === "installed");

  return (
    <div className="space-y-6">
      <H1 lead={t("members.lead")}>{t("members.title")}</H1>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted uppercase">
            <tr>
              <th className="px-5 py-3.5 font-bold">{t("members.name")}</th>
              <th className="px-5 py-3.5 font-bold">{t("members.tier")}</th>
              <th className="px-5 py-3.5 font-bold">{t("members.area")}</th>
              <th className="px-5 py-3.5 font-bold">{t("members.since")}</th>
              <th className="px-5 py-3.5 font-bold">{t("members.nextChange")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {members.map((m) => {
              const pkg = packages.find((p) => p.id === m.packageId);
              const next = m.installedAt && pkg ? new Date(new Date(m.installedAt).getTime() + pkg.accessDays * 86_400_000).toISOString() : undefined;
              return (
                <tr key={m.id}>
                  <td className="px-5 py-3.5">
                    <Link href={`/admin/applications/${m.id}`} className="font-bold text-ink hover:underline">
                      {m.fullName}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={pkg?.unlocksTier === "vip" ? "gold" : "neutral"}>
                      {pkg?.unlocksTier === "vip" ? <Crown className="size-3.5" /> : <Sprout className="size-3.5" />}
                      {pkg ? tr(pkg.name, locale) : ""}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-muted">{m.city}</td>
                  <td className="px-5 py-3.5 text-muted">{formatDate(m.installedAt, locale)}</td>
                  <td className="px-5 py-3.5 text-muted">{formatDate(next, locale)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ------------------------------ Packages ----------------------------- */

export function AdminPackagesScreen() {
  const t = useTranslations("admin");
  const tp = useTranslations("packages");
  const locale = useLocale();
  const { packages, savePackage } = useStore();
  const sorted = [...packages].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <H1 lead={t("packages.lead")}>{t("packages.title")}</H1>
        <Link href="/admin/packages/new" className={buttonClass("accent", "md")}>
          <Plus className="size-4" />
          {t("packages.new")}
        </Link>
      </div>
      <ul className="space-y-3">
        {sorted.map((p) => (
          <li key={p.id}>
            <Card className={cn("flex flex-wrap items-center justify-between gap-4 p-5", !p.isActive && "opacity-60")}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-extrabold text-navy-900">{tr(p.name, locale)}</p>
                  <Badge tone={p.unlocksTier === "vip" ? "gold" : "neutral"}>{tp(`tier.${p.unlocksTier}`)}</Badge>
                  {p.isHighlighted ? <Badge tone="emerald">{tp("popular")}</Badge> : null}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {formatMoney(p.productPriceCents, locale)} + {formatMoney(p.installationFeeCents, locale)} {tp("installation")} · {tp("accessDays", { days: p.accessDays })}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Toggle checked={p.isActive} onChange={(v) => savePackage({ ...p, isActive: v })} label={p.isActive ? t("packages.active") : t("packages.inactive")} />
                <Link href={`/admin/packages/${p.id}`} className={buttonClass("outline", "sm")}>
                  <Pencil className="size-4" />
                  {t("packages.edit")}
                </Link>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

function blankPackage(sortOrder: number): FilterPackage {
  return {
    id: uid("p"),
    slug: "",
    name: { el: "", en: "" },
    tagline: { el: "", en: "" },
    filterModel: { el: "", en: "" },
    features: [],
    products: ["filter"],
    cartridgeMonths: 6,
    productPriceCents: 0,
    installationFeeCents: 0,
    unlocksTier: "starter",
    accessDays: 30,
    isActive: true,
    isHighlighted: false,
    sortOrder,
  };
}

export function PackageEditorScreen({ id }: { id: string }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const toast = useToast();
  const { packages, savePackage } = useStore();
  const existing = id === "new" ? undefined : packages.find((p) => p.id === id);
  const [pkg, setPkg] = useState<FilterPackage>(() => existing ?? blankPackage(packages.length + 1));
  const [featuresEl, setFeaturesEl] = useState(() => (existing?.features ?? []).map((f) => f.el).join("\n"));
  const [featuresEn, setFeaturesEn] = useState(() => (existing?.features ?? []).map((f) => f.en ?? "").join("\n"));
  const set = <K extends keyof FilterPackage>(key: K, value: FilterPackage[K]) => setPkg((p) => ({ ...p, [key]: value }));

  if (id !== "new" && !existing) return <NotFoundState backHref="/admin/packages" />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const el = featuresEl.split("\n").map((s) => s.trim()).filter(Boolean);
    const en = featuresEn.split("\n").map((s) => s.trim());
    savePackage({
      ...pkg,
      slug: pkg.slug || slugify(pkg.name.en || pkg.name.el),
      features: el.map((text, i) => ({ el: text, en: en[i] || undefined })),
      welcomeGift: pkg.welcomeGift?.el ? pkg.welcomeGift : undefined,
    });
    toast(t("packages.saved"));
    router.push("/admin/packages");
  };

  const num = (value: string) => Number(value) || 0;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Link href="/admin/packages" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" />
        {t("packages.title")}
      </Link>
      <H1 lead={t("packages.editorLead")}>{existing ? t("packages.editTitle") : t("packages.newTitle")}</H1>

      <Card className="space-y-5 p-6">
        <I18nField label={t("packages.fields.name")} value={pkg.name} onChange={(v) => set("name", v)} required />
        <I18nField label={t("packages.fields.tagline")} value={pkg.tagline} onChange={(v) => set("tagline", v)} />
        <I18nField label={t("packages.fields.filterModel")} value={pkg.filterModel} onChange={(v) => set("filterModel", v)} required />
        <I18nField label={t("packages.fields.gift")} value={pkg.welcomeGift ?? { el: "", en: "" }} onChange={(v) => set("welcomeGift", v)} />
      </Card>

      <Card className="space-y-5 p-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t("packages.fields.price")}>
            <Input required type="number" min="0" step="0.01" value={pkg.productPriceCents / 100} onChange={(e) => set("productPriceCents", Math.round(num(e.target.value) * 100))} />
          </Field>
          <Field label={t("packages.fields.installation")}>
            <Input required type="number" min="0" step="0.01" value={pkg.installationFeeCents / 100} onChange={(e) => set("installationFeeCents", Math.round(num(e.target.value) * 100))} />
          </Field>
          <Field label={t("packages.fields.cartridge")}>
            <Input required type="number" min="1" value={pkg.cartridgeMonths} onChange={(e) => set("cartridgeMonths", num(e.target.value))} />
          </Field>
          <Field label={t("packages.fields.tier")}>
            <Select value={pkg.unlocksTier} onChange={(e) => set("unlocksTier", e.target.value as "starter" | "vip")}>
              <option value="starter">Starter (Tier 1)</option>
              <option value="vip">VIP (Tier 2)</option>
            </Select>
          </Field>
          <Field label={t("packages.fields.days")}>
            <Input required type="number" min="1" value={pkg.accessDays} onChange={(e) => set("accessDays", num(e.target.value))} />
          </Field>
          <Field label={t("packages.fields.order")}>
            <Input type="number" min="1" value={pkg.sortOrder} onChange={(e) => set("sortOrder", num(e.target.value))} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <Toggle checked={pkg.isActive} onChange={(v) => set("isActive", v)} label={t("packages.active")} />
          <Toggle checked={pkg.isHighlighted} onChange={(v) => set("isHighlighted", v)} label={t("packages.fields.highlight")} />
          <Toggle
            checked={(pkg.products ?? []).includes("camera")}
            onChange={(v) => set("products", v ? ["filter", "camera"] : ["filter"])}
            label={t("packages.fields.camera")}
          />
        </div>
      </Card>

      <Card className="space-y-5 p-6">
        <p className="text-sm text-muted">{t("packages.fields.featuresHint")}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={`${t("packages.fields.features")} (ΕΛ)`}>
            <Textarea rows={6} value={featuresEl} onChange={(e) => setFeaturesEl(e.target.value)} />
          </Field>
          <Field label={`${t("packages.fields.features")} (EN)`}>
            <Textarea rows={6} value={featuresEn} onChange={(e) => setFeaturesEn(e.target.value)} />
          </Field>
        </div>
      </Card>

      <Button type="submit" variant="accent" size="lg">
        {t("packages.save")}
      </Button>
    </form>
  );
}

/* ----------------------------- Suppliers ----------------------------- */

const supplierTone: Record<SupplierStatus, "amber" | "emerald" | "red" | "neutral"> = {
  pending: "amber",
  approved: "emerald",
  rejected: "red",
  suspended: "neutral",
};

function FilterPills<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count: number }[];
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
            value === o.value ? "border-navy-800 bg-navy-800 text-white" : "border-line bg-surface text-muted",
          )}
        >
          {o.label} <span className="ml-1 opacity-70">{o.count}</span>
        </button>
      ))}
    </div>
  );
}

export function AdminSuppliersScreen({ initialStatus }: { initialStatus?: string }) {
  const t = useTranslations("admin");
  const ts = useTranslations("supplierStatus");
  const locale = useLocale();
  const toast = useToast();
  const { suppliers, offers, setSupplierStatus, toggleSupplierFeatured } = useStore();
  const statuses: SupplierStatus[] = ["pending", "approved", "rejected", "suspended"];
  const [status, setStatus] = useState<SupplierStatus | "all">(
    statuses.find((s) => s === initialStatus) ?? (suppliers.some((s) => s.status === "pending") ? "pending" : "all"),
  );
  const list = status === "all" ? suppliers : suppliers.filter((s) => s.status === status);

  return (
    <div className="space-y-6">
      <H1 lead={t("suppliers.lead")}>{t("suppliers.title")}</H1>
      <FilterPills
        value={status}
        onChange={setStatus}
        options={[
          { value: "all" as const, label: t("all"), count: suppliers.length },
          ...statuses.map((s) => ({ value: s, label: ts(s), count: suppliers.filter((x) => x.status === s).length })),
        ]}
      />
      <ul className="space-y-3">
        {list.map((s) => {
          const category = categories.find((c) => c.id === s.categoryId);
          return (
            <li key={s.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <SupplierLogo initials={s.initials} hue={s.hue} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-ink">{s.name}</p>
                      <Badge tone={supplierTone[s.status]}>{ts(s.status)}</Badge>
                      {s.isFeatured ? (
                        <Badge tone="gold">
                          <Star className="size-3.5" />
                          {t("featured")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {category ? tr(category.name, locale) : ""} · {s.contactEmail} · {t("suppliers.offers", { count: offers.filter((o) => o.supplierId === s.id).length })}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{tr(s.description, locale)}</p>
                    <p className="mt-1 truncate font-mono text-xs text-navy-700">{s.eshopUrl}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {s.status !== "approved" ? (
                    <Button size="sm" variant="accent" onClick={() => { setSupplierStatus(s.id, "approved"); toast(t("suppliers.approvedToast")); }}>
                      <Check className="size-4" />
                      {t("approve")}
                    </Button>
                  ) : null}
                  {s.status === "pending" ? (
                    <Button size="sm" variant="danger" onClick={() => setSupplierStatus(s.id, "rejected")}>
                      <X className="size-4" />
                      {t("reject")}
                    </Button>
                  ) : null}
                  {s.status === "approved" ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => toggleSupplierFeatured(s.id)}>
                        <Star className={cn("size-4", s.isFeatured && "fill-gold-600 text-gold-600")} />
                        {s.isFeatured ? t("unfeature") : t("feature")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setSupplierStatus(s.id, "suspended")}>
                        {t("suppliers.suspend")}
                      </Button>
                      <Link href={`/suppliers/${s.slug}`} className={buttonClass("ghost", "sm")}>
                        <Eye className="size-4" />
                        {t("view")}
                      </Link>
                    </>
                  ) : null}
                </div>
              </Card>
            </li>
          );
        })}
        {list.length === 0 ? <p className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">{t("emptyList")}</p> : null}
      </ul>
    </div>
  );
}

/* ------------------------------- Offers ------------------------------ */

export function AdminOffersScreen({ initialStatus }: { initialStatus?: string }) {
  const t = useTranslations("admin");
  const ts = useTranslations("offerStatus");
  const to = useTranslations("offer");
  const locale = useLocale();
  const toast = useToast();
  const { offers, suppliers, setOfferStatus, toggleOfferFeatured } = useStore();
  const statuses: OfferStatus[] = ["pending_review", "approved", "rejected", "paused", "draft"];
  const [status, setStatus] = useState<OfferStatus | "all">(
    statuses.find((s) => s === initialStatus) ?? (offers.some((o) => o.status === "pending_review") ? "pending_review" : "all"),
  );
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const list = status === "all" ? offers : offers.filter((o) => o.status === status);

  return (
    <div className="space-y-6">
      <H1 lead={t("offers.lead")}>{t("offers.title")}</H1>
      <FilterPills
        value={status}
        onChange={setStatus}
        options={[
          { value: "all" as const, label: t("all"), count: offers.length },
          ...statuses.map((s) => ({ value: s, label: ts(s), count: offers.filter((o) => o.status === s).length })),
        ]}
      />
      <ul className="space-y-3">
        {list.map((o) => {
          const supplier = suppliers.find((s) => s.id === o.supplierId);
          return (
            <li key={o.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={offerStatusTone[o.status]}>{ts(o.status)}</Badge>
                  <Badge>{to(`types.${o.type}`)}</Badge>
                  {o.minTier === "vip" ? <Badge tone="gold"><Crown className="size-3.5" />VIP</Badge> : null}
                  {o.isFeatured ? <Badge tone="gold"><Star className="size-3.5" />{t("featured")}</Badge> : null}
                </div>
                <p className="mt-2 text-base font-bold text-ink">{tr(o.title, locale)}</p>
                <p className="text-sm text-muted">
                  {supplier?.name} · {t("offers.saving", { amount: formatMoney(o.estSavingsCents, locale) })} · {t("offers.claims", { count: o.stats.claims })}
                </p>
                {!o.title.en ? <p className="mt-1 text-xs font-semibold text-amber-700">{t("offers.missingEn")}</p> : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  {o.status === "pending_review" || o.status === "rejected" ? (
                    <Button size="sm" variant="accent" onClick={() => { setOfferStatus(o.id, "approved"); toast(t("offers.approvedToast")); }}>
                      <Check className="size-4" />
                      {t("approve")}
                    </Button>
                  ) : null}
                  {o.status === "pending_review" || o.status === "approved" ? (
                    <Button size="sm" variant="danger" onClick={() => { setRejecting(o.id); setReason(""); }}>
                      <X className="size-4" />
                      {t("reject")}
                    </Button>
                  ) : null}
                  {o.status === "approved" ? (
                    <Button size="sm" variant="outline" onClick={() => toggleOfferFeatured(o.id)}>
                      <Star className={cn("size-4", o.isFeatured && "fill-gold-600 text-gold-600")} />
                      {o.isFeatured ? t("unfeature") : t("offers.featureHome")}
                    </Button>
                  ) : null}
                  <Link href={`/offers/${o.slug}`} className={buttonClass("ghost", "sm")}>
                    <Eye className="size-4" />
                    {t("view")}
                  </Link>
                </div>
              </Card>
            </li>
          );
        })}
        {list.length === 0 ? <p className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">{t("emptyList")}</p> : null}
      </ul>

      <Modal open={rejecting !== null} onClose={() => setRejecting(null)} title={t("offers.rejectTitle")} closeLabel={t("close")}>
        <Field label={t("offers.rejectReason")} hint={t("offers.rejectHint")}>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
        </Field>
        <Button
          variant="danger"
          className="mt-5 w-full"
          disabled={!reason.trim()}
          onClick={() => {
            if (rejecting) setOfferStatus(rejecting, "rejected", reason.trim());
            setRejecting(null);
          }}
        >
          {t("reject")}
        </Button>
      </Modal>
    </div>
  );
}

/* ---------------------- Categories and settings ---------------------- */

export function AdminCategoriesScreen() {
  const t = useTranslations("admin");
  const { offers } = useStore();
  return (
    <div className="space-y-6">
      <H1 lead={t("categories.lead")}>{t("categories.title")}</H1>
      <Card className="divide-y divide-line">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-4 p-4">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CategoryIcon name={c.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{c.name.el}</p>
              <p className="text-sm text-muted">{c.name.en} · /{c.slug}</p>
            </div>
            <Badge>{t("categories.offers", { count: offers.filter((o) => o.categoryId === c.id).length })}</Badge>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function AdminSettingsScreen() {
  const t = useTranslations("admin");
  const toast = useToast();
  const [enforce, setEnforce] = useState(false);

  return (
    <div className="space-y-6">
      <H1 lead={t("settings.lead")}>{t("settings.title")}</H1>
      <Card className="space-y-5 p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("settings.platformName")}>
            <Input defaultValue="ALARCO CLUB" />
          </Field>
          <Field label={t("settings.contactEmail")}>
            <Input type="email" defaultValue="hello@alarco.club" />
          </Field>
          <Field label={t("settings.reminderDays")} hint={t("settings.reminderHint")}>
            <Input type="number" min="1" defaultValue={30} />
          </Field>
          <Field label={t("settings.counterOverride")} hint={t("settings.counterHint")}>
            <Input type="number" min="0" placeholder="—" />
          </Field>
        </div>
        <div>
          <Toggle checked={enforce} onChange={setEnforce} label={t("settings.enforceExpiry")} />
          <p className="mt-2 text-sm text-muted">{t("settings.enforceHint")}</p>
        </div>
        <Button onClick={() => toast(t("settings.saved"))}>
          {t("settings.save")}
        </Button>
      </Card>
    </div>
  );
}
