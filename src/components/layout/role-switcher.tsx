"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Crown, Eye, FlaskConical, RotateCcw, ShieldCheck, Sprout, Store, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const roles: { role: Role; icon: typeof Eye; home: string }[] = [
  { role: "guest", icon: Eye, home: "/" },
  { role: "starter", icon: Sprout, home: "/account" },
  { role: "vip", icon: Crown, home: "/account" },
  { role: "supplier", icon: Store, home: "/supplier" },
  { role: "admin", icon: ShieldCheck, home: "/admin" },
];

/** Demo-only control for trying every role. Removed when real auth lands in Step 3. */
export function RoleSwitcher() {
  const t = useTranslations("roleSwitcher");
  const { role, setRole, resetDemo, live } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (live) return null; // real accounts decide the role

  return (
    <div className="fixed right-3 bottom-20 z-50 md:right-5 md:bottom-5">
      {open ? (
        <div className="animate-rise w-64 rounded-3xl border border-line bg-surface p-3 shadow-lift">
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("title")}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="rounded-full p-1.5 text-muted hover:bg-navy-50"
            >
              <X className="size-4" />
            </button>
          </div>
          <ul className="space-y-1">
            {roles.map(({ role: r, icon: Icon, home }) => (
              <li key={r}>
                <button
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setOpen(false);
                    router.push(home);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors",
                    role === r ? "bg-navy-800 text-white" : "hover:bg-navy-50",
                  )}
                >
                  <Icon className={cn("size-4", role === r ? "text-emerald-500" : "text-muted")} />
                  <span>
                    <span className="block font-semibold">{t(`roles.${r}.name`)}</span>
                    <span className={cn("block text-xs", role === r ? "text-white/70" : "text-muted")}>
                      {t(`roles.${r}.hint`)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              setOpen(false);
            }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2 text-xs font-semibold text-muted hover:text-ink"
          >
            <RotateCcw className="size-3.5" />
            {t("reset")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full bg-navy-900 py-2.5 pr-4 pl-3 text-xs font-bold text-white shadow-lift"
        >
          <FlaskConical className="size-4 text-emerald-500" />
          <span className="opacity-70">{t("label")}:</span>
          {t(`roles.${role}.name`)}
        </button>
      )}
    </div>
  );
}
