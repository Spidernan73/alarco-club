"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Check, ChevronLeft, CircleCheckBig, MessageSquareText, Phone, ShieldCheck } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { sendOtp, stashApplication } from "@/lib/auth-flow";
import { useStore } from "@/lib/store";
import type { TimeSlot } from "@/lib/types";
import { cn, formatMoney, tr } from "@/lib/utils";
import { Container, PageHeading } from "@/components/layout/page-shell";
import { PackageCard } from "@/components/packages/package-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { NotFoundState } from "@/components/ui/states";

export function JoinScreen() {
  const t = useTranslations("join");
  const { packages } = useStore();
  const active = packages.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <Container className="py-12">
      <PageHeading eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} className="mx-auto text-center" />
      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {active.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} />
        ))}
      </div>
      <ul className="mx-auto mt-12 grid max-w-3xl gap-4 text-sm text-muted sm:grid-cols-3">
        {[t("trust.one"), t("trust.two"), t("trust.three")].map((text) => (
          <li key={text} className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            {text}
          </li>
        ))}
      </ul>
    </Container>
  );
}

const slots: TimeSlot[] = ["morning", "midday", "afternoon", "evening"];

export function JoinFormScreen({ slug, kind = "new" }: { slug: string; kind?: "new" | "upgrade" | "renewal" }) {
  const t = useTranslations("join");
  const locale = useLocale();
  const router = useRouter();
  const { packages, submitApplication, live, user } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pkg = packages.find((p) => p.slug === slug && p.isActive);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<TimeSlot>("afternoon");
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);

  if (!pkg) return <NotFoundState backHref="/join" />;

  const total = pkg.productPriceCents + pkg.installationFeeCents;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const input = {
      packageId: pkg.id,
      kind,
      fullName,
      phone,
      city,
      region,
      email: channel === "email" ? email : undefined,
      preferredDate: date || undefined,
      preferredSlot: slot,
      priceCents: pkg.productPriceCents,
      installationFeeCents: pkg.installationFeeCents,
    };
    setBusy(true);
    setError(null);
    try {
      if (live && !user) {
        // An account is required: confirm the phone or email first, then the
        // application is filed automatically after the code is verified.
        const problem = await sendOtp(channel, channel === "sms" ? phone : email);
        if (problem) {
          setError(t("form.otpError"));
          return;
        }
        stashApplication(input);
        router.push(`/verify?via=${channel}`);
        return;
      }
      const application = await submitApplication(input);
      router.push(`/join/success?id=${application.id}`);
    } catch {
      setError(t("form.submitError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container className="py-8">
      <Link href="/join" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" />
        {t("form.back")}
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={onSubmit} className="space-y-6">
          <PageHeading title={t(`form.title.${kind}`)} lead={t("form.lead")} />

          <Card className="space-y-5 p-6">
            <h2 className="text-base font-bold text-ink">{t("form.details")}</h2>
            <Field label={t("form.fullName")}>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" placeholder={t("form.fullNamePlaceholder")} />
            </Field>
            <Field label={t("form.phone")} hint={t("form.phoneHint")}>
              <Input required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="69X XXX XXXX" pattern="[0-9 +]{10,16}" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("form.city")}>
                <Input required value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" placeholder={t("form.cityPlaceholder")} />
              </Field>
              <Field label={t("form.region")}>
                <Input required value={region} onChange={(e) => setRegion(e.target.value)} placeholder={t("form.regionPlaceholder")} />
              </Field>
            </div>
            <p className="rounded-2xl bg-navy-50 p-3 text-sm text-muted">{t("form.addressNote")}</p>
          </Card>

          <Card className="space-y-5 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <CalendarDays className="size-5 text-emerald-600" />
              {t("form.appointment")}
            </h2>
            <Field label={t("form.date")} hint={t("form.dateHint")}>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
            </Field>
            <div>
              <p className="mb-2 text-sm font-semibold text-ink">{t("form.slot")}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    aria-pressed={slot === s}
                    className={cn(
                      "rounded-2xl border px-3 py-3 text-center text-sm font-semibold transition-colors",
                      slot === s ? "border-navy-800 bg-navy-800 text-white" : "border-line bg-surface text-ink hover:border-navy-600",
                    )}
                  >
                    {t(`slots.${s}.name`)}
                    <span className={cn("block text-xs font-medium", slot === s ? "text-white/70" : "text-muted")}>
                      {t(`slots.${s}.hours`)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="space-y-5 p-6">
            <h2 className="text-base font-bold text-ink">{t("form.account")}</h2>
            <p className="-mt-3 text-sm text-muted">{t("form.accountLead")}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["sms", "email"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChannel(c)}
                  aria-pressed={channel === c}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition-colors",
                    channel === c ? "border-emerald-600 bg-emerald-50" : "border-line hover:border-navy-600",
                  )}
                >
                  {c === "sms" ? <Phone className="size-5 text-emerald-700" /> : <MessageSquareText className="size-5 text-emerald-700" />}
                  {t(`form.channel.${c}`)}
                </button>
              ))}
            </div>
            {channel === "email" ? (
              <Field label="Email">
                <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" />
              </Field>
            ) : null}
            <label className="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 size-4 accent-emerald-600" />
              <span>{t("form.terms")}</span>
            </label>
          </Card>

          {error ? <p className="rounded-2xl bg-red-50 p-3.5 text-sm font-semibold text-red-700">{error}</p> : null}
          {live && !user ? <p className="text-sm text-muted">{t("form.otpNote")}</p> : null}
          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={busy}>
            {t("form.submit")}
          </Button>
        </form>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("summary.title")}</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-navy-900">{tr(pkg.name, locale)}</h2>
              <Badge tone={pkg.unlocksTier === "vip" ? "gold" : "neutral"}>{pkg.unlocksTier.toUpperCase()}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted">{tr(pkg.filterModel, locale)}</p>
            <ul className="mt-5 space-y-2 text-sm">
              {pkg.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {tr(f, locale)}
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t("summary.filter")}</dt>
                <dd className="font-semibold">{formatMoney(pkg.productPriceCents, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{t("summary.installation")}</dt>
                <dd className="font-semibold">{formatMoney(pkg.installationFeeCents, locale)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base">
                <dt className="font-bold">{t("summary.total")}</dt>
                <dd className="font-extrabold text-navy-900">{formatMoney(total, locale)}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
              {total === 0 ? t("summary.freeNote") : t("summary.payNote")}
            </p>
          </Card>
        </aside>
      </div>
    </Container>
  );
}

export function JoinSuccessScreen({ id }: { id?: string }) {
  const t = useTranslations("join");
  const locale = useLocale();
  const { applications, packages } = useStore();
  const application = applications.find((a) => a.id === id);
  const pkg = packages.find((p) => p.id === application?.packageId);

  return (
    <Container className="max-w-xl py-16 text-center">
      <span className="animate-pop mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CircleCheckBig className="size-10" />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-navy-900">{t("success.title")}</h1>
      <p className="mt-3 text-muted">
        {t("success.lead", { name: application?.fullName.split(" ")[0] ?? "", pkg: pkg ? tr(pkg.name, locale) : "" })}
      </p>
      <ol className="mt-8 space-y-3 text-left">
        {[t("success.steps.one"), t("success.steps.two"), t("success.steps.three")].map((text, i) => (
          <li key={i} className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-white">
              {i + 1}
            </span>
            <span className="pt-1 text-sm text-ink">{text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 rounded-2xl bg-navy-50 p-4 text-sm text-muted">{t("success.demo")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/offers" className={buttonClass("primary", "md")}>
          {t("success.browse")}
        </Link>
        <Link href="/" className={buttonClass("outline", "md")}>
          {t("success.home")}
        </Link>
      </div>
    </Container>
  );
}
