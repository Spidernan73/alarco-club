"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Compass, ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Button, buttonClass } from "./button";

export function NotFoundState({ backHref = "/" }: { backHref?: string }) {
  const t = useTranslations("states");
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <Compass className="mx-auto size-12 text-muted" />
      <h1 className="mt-4 text-2xl font-extrabold text-navy-900">{t("notFound.title")}</h1>
      <p className="mt-2 text-muted">{t("notFound.text")}</p>
      <Link href={backHref} className={buttonClass("primary", "md", "mt-6")}>
        {t("notFound.back")}
      </Link>
    </div>
  );
}

/**
 * Client-side gate for the demo. In Step 3 the same check runs on the server
 * against the Supabase session, and RLS protects the data itself.
 */
export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const t = useTranslations("states");
  const tr = useTranslations("roleSwitcher");
  const { role, setRole, hydrated } = useStore();

  if (!hydrated) {
    return <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted">…</div>;
  }
  if (roles.includes(role)) return <>{children}</>;

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <ShieldAlert className="mx-auto size-12 text-muted" />
      <h1 className="mt-4 text-2xl font-extrabold text-navy-900">{t("forbidden.title")}</h1>
      <p className="mt-2 text-muted">{t("forbidden.text")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {roles.map((r) => (
          <Button key={r} variant="outline" onClick={() => setRole(r)}>
            {t("forbidden.switchTo", { role: tr(`roles.${r}.name`) })}
          </Button>
        ))}
      </div>
    </div>
  );
}
