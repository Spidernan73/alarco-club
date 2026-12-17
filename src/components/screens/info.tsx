"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { BarChart3, ChevronDown, Droplets, KeyRound, Mail, MousePointerClick, Phone, Send, ShieldCheck, Sparkles, Users, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Container, PageHeading } from "@/components/layout/page-shell";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";

export function HowItWorksScreen() {
  const t = useTranslations("howItWorks");
  const steps = [
    { icon: Droplets, key: "one" },
    { icon: KeyRound, key: "two" },
    { icon: MousePointerClick, key: "three" },
    { icon: Wallet, key: "four" },
  ] as const;

  return (
    <Container className="py-12">
      <PageHeading eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <ol className="mt-10 grid gap-5 md:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.key}>
            <Card className="h-full p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <s.icon className="size-6" />
                </span>
                <span className="text-sm font-extrabold text-muted">0{i + 1}</span>
              </div>
              <h2 className="mt-5 text-xl font-bold text-ink">{t(`steps.${s.key}.title`)}</h2>
              <p className="mt-2 leading-relaxed text-muted">{t(`steps.${s.key}.text`)}</p>
            </Card>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-navy-900 p-8 text-white">
        <p className="max-w-lg text-lg font-semibold">{t("cta.text")}</p>
        <Link href="/join" className={buttonClass("accent", "lg")}>
          {t("cta.button")}
        </Link>
      </div>
    </Container>
  );
}

export function FaqScreen() {
  const t = useTranslations("faq");
  const keys = ["q1", "q2", "q3", "q4", "q5", "q6", "q7"] as const;
  return (
    <Container className="max-w-3xl py-12">
      <PageHeading eyebrow={t("eyebrow")} title={t("title")} />
      <div className="mt-8 space-y-3">
        {keys.map((k) => (
          <details key={k} className="group rounded-3xl border border-line bg-surface p-5 shadow-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink">
              {t(`${k}.q`)}
              <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 leading-relaxed text-muted">{t(`${k}.a`)}</p>
          </details>
        ))}
      </div>
    </Container>
  );
}

export function ContactScreen() {
  const t = useTranslations("contact");
  const toast = useToast();
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.currentTarget.reset();
    setSent(true);
    toast(t("sent"));
  };

  return (
    <Container className="py-12">
      <PageHeading eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <form onSubmit={onSubmit} className="space-y-5">
            <Field label={t("name")}>
              <Input required autoComplete="name" />
            </Field>
            <Field label={t("email")}>
              <Input required type="email" autoComplete="email" />
            </Field>
            <Field label={t("message")}>
              <Textarea required rows={5} />
            </Field>
            <Button type="submit" variant="primary">
              <Send className="size-4" />
              {t("send")}
            </Button>
            {sent ? <p className="text-sm font-semibold text-emerald-700">{t("sent")}</p> : null}
          </form>
        </Card>
        <Card className="space-y-4 p-6 text-sm">
          <p className="flex items-center gap-3 font-semibold text-ink">
            <Phone className="size-5 text-emerald-600" /> 210 000 0000
          </p>
          <p className="flex items-center gap-3 font-semibold text-ink">
            <Mail className="size-5 text-emerald-600" /> hello@alarco.club
          </p>
          <p className="text-muted">{t("hours")}</p>
        </Card>
      </div>
    </Container>
  );
}

export function LegalScreen({ doc }: { doc: "terms" | "privacy" | "cookies" }) {
  const t = useTranslations("legal");
  return (
    <Container className="max-w-3xl py-12">
      <PageHeading eyebrow={t("eyebrow")} title={t(`${doc}.title`)} />
      <p className="mt-6 rounded-2xl bg-gold-100 p-4 text-sm font-medium text-gold-600">{t("placeholder")}</p>
      <div className="mt-6 space-y-4 leading-relaxed text-muted">
        <p>{t(`${doc}.p1`)}</p>
        <p>{t(`${doc}.p2`)}</p>
      </div>
    </Container>
  );
}

export function ForBusinessScreen() {
  const t = useTranslations("forBusiness");
  const points = [
    { icon: Users, key: "one" },
    { icon: Sparkles, key: "two" },
    { icon: BarChart3, key: "three" },
    { icon: ShieldCheck, key: "four" },
  ] as const;

  return (
    <>
      <section className="bg-navy-900 text-white">
        <Container className="py-16 sm:py-20">
          <p className="text-xs font-bold tracking-[0.2em] text-emerald-500 uppercase">{t("eyebrow")}</p>
          <h1 className="mt-3 max-w-2xl text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/75">{t("lead")}</p>
          <Link href="/supplier/register" className={buttonClass("accent", "lg", "mt-8")}>
            {t("cta")}
          </Link>
        </Container>
      </section>
      <Container className="py-12">
        <ul className="grid gap-5 md:grid-cols-2">
          {points.map((p) => (
            <li key={p.key}>
              <Card className="h-full p-7">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <p.icon className="size-6" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-ink">{t(`points.${p.key}.title`)}</h2>
                <p className="mt-2 leading-relaxed text-muted">{t(`points.${p.key}.text`)}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
