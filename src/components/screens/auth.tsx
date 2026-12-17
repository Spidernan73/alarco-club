"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Mail, Smartphone } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { sendOtp, takeStashedApplication, verifyOtp } from "@/lib/auth-flow";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";

export function LoginScreen() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [value, setValue] = useState("");
  const { live } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (live) {
      setBusy(true);
      setError(null);
      const problem = await sendOtp(channel, value);
      setBusy(false);
      if (problem) {
        setError(t("errors.send"));
        return;
      }
    }
    router.push(`/verify?via=${channel}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Link href="/" className="mx-auto">
        <Brand />
      </Link>
      <Card className="mt-8 p-7">
        <h1 className="text-2xl font-extrabold text-navy-900">{t("login.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("login.lead")}</p>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-navy-50 p-1">
          {(["sms", "email"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setChannel(c);
                setValue("");
              }}
              aria-pressed={channel === c}
              className={cn(
                "flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors",
                channel === c ? "bg-surface text-ink shadow-sm" : "text-muted",
              )}
            >
              {c === "sms" ? <Smartphone className="size-4" /> : <Mail className="size-4" />}
              {t(`login.${c}`)}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-5">
          {channel === "sms" ? (
            <Field label={t("login.phone")}>
              <Input required type="tel" inputMode="tel" value={value} onChange={(e) => setValue(e.target.value)} placeholder="69X XXX XXXX" autoComplete="tel" />
            </Field>
          ) : (
            <Field label="Email">
              <Input required type="email" value={value} onChange={(e) => setValue(e.target.value)} placeholder="name@example.com" autoComplete="email" />
            </Field>
          )}
          {error ? <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {t("login.submit")}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          {t("login.noAccount")}{" "}
          <Link href="/join" className="font-bold text-navy-700 hover:underline">
            {t("login.join")}
          </Link>
        </p>
      </Card>
      {live ? null : <p className="mt-4 text-center text-xs text-muted">{t("demo")}</p>}
    </div>
  );
}

export function VerifyScreen({ via }: { via: "sms" | "email" }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const { setRole, live, user, submitApplication } = useStore();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  // Live: once the session is in place, file an application that was filled
  // in before signing in, then continue.
  useEffect(() => {
    if (!live || !verified || !user) return;
    const pending = takeStashedApplication();
    if (!pending) {
      router.replace("/account");
      return;
    }
    submitApplication(pending)
      .then((application) => router.replace(`/join/success?id=${application.id}`))
      .catch(() => router.replace("/account/membership"));
  }, [live, verified, user, router, submitApplication]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (live) {
      setBusy(true);
      setError(null);
      const problem = await verifyOtp(code);
      if (problem) {
        setBusy(false);
        setError(t("errors.code"));
        return;
      }
      setVerified(true);
      return;
    }
    // Demo: any 6 digits sign you in as a Starter member
    setRole("starter");
    router.push("/account");
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Link href="/" className="mx-auto">
        <Brand />
      </Link>
      <Card className="mt-8 p-7">
        <h1 className="text-2xl font-extrabold text-navy-900">{t("verify.title")}</h1>
        <p className="mt-1 text-sm text-muted">
          {t(`verify.lead.${via}`)}
          {live && via === "email" ? ` ${t("verify.emailLink")}` : ""}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <Input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            placeholder="000000"
            aria-label={t("verify.code")}
            className="h-14 text-center font-mono text-2xl tracking-[0.5em]"
          />
          {error ? <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {t("verify.submit")}
          </Button>
        </form>
      </Card>
      {live ? null : <p className="mt-4 text-center text-xs text-muted">{t("demo")}</p>}
    </div>
  );
}
