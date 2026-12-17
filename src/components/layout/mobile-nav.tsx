"use client";

import { useTranslations } from "next-intl";
import { Heart, Home, Tag, UserRound, Wallet } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** App-like bottom tab bar, shown on small screens only. */
export function MobileNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { role, live, user } = useStore();
  const isMember = role === "starter" || role === "vip" || (live && Boolean(user) && role === "guest");

  const items = [
    { href: "/", icon: Home, label: t("home"), exact: true },
    { href: "/offers", icon: Tag, label: t("offers") },
    { href: isMember ? "/account/wallet" : "/join", icon: Wallet, label: t("wallet") },
    { href: isMember ? "/account/favorites" : "/join", icon: Heart, label: t("favorites") },
    {
      href: isMember ? "/account" : role === "supplier" ? "/supplier" : role === "admin" ? "/admin" : "/login",
      icon: UserRound,
      label: t("profile"),
    },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map((item, i) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={i}>
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold whitespace-nowrap",
                  active ? "text-navy-800" : "text-muted",
                )}
              >
                <item.icon className={cn("size-5", active && "text-emerald-600")} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
