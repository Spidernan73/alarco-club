"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Mail, Smartphone } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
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

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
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
          <Button type="submit" size="lg" className="w-full">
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
      <p className="mt-4 text-center text-xs text-muted">{t("demo")}</p>
    </div>
  );
}

export function VerifyScreen({ via }: { via: "sms" | "email" }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const { setRole } = useStore();
  const [code, setCode] = useState("");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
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
        <p className="mt-1 text-sm text-muted">{t(`verify.lead.${via}`)}</p>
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
          <Button type="submit" size="lg" className="w-full">
            {t("verify.submit")}
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-xs text-muted">{t("demo")}</p>
    </div>
  );
}
