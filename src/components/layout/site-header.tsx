"use client";

import { useTranslations } from "next-intl";
import { Heart, LayoutDashboard, Store, UserRound, Wallet, LogOut } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";
import { LocaleSwitcher } from "./locale-switcher";

const nav = [
  { href: "/offers", key: "offers" },
  { href: "/suppliers", key: "suppliers" },
  { href: "/join", key: "packages" },
  { href: "/how-it-works", key: "howItWorks" },
] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { role, live, user, signOut } = useStore();
  const isMember = role === "starter" || role === "vip";

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" aria-label="ALARCO CLUB">
          <Brand />
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                pathname.startsWith(item.href)
                  ? "bg-navy-50 text-navy-800"
                  : "text-muted hover:text-ink",
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LocaleSwitcher />
          {isMember ? (
            <>
              <Link
                href="/account/favorites"
                aria-label={t("favorites")}
                className="hidden rounded-full p-2.5 text-muted hover:bg-navy-50 hover:text-ink sm:block"
              >
                <Heart className="size-5" />
              </Link>
              <Link
                href="/account/wallet"
                aria-label={t("wallet")}
                className="hidden rounded-full p-2.5 text-muted hover:bg-navy-50 hover:text-ink sm:block"
              >
                <Wallet className="size-5" />
              </Link>
              <Link href="/account" className={buttonClass("primary", "sm", "hidden sm:inline-flex")}>
                <UserRound className="size-4" />
                {t("account")}
              </Link>
            </>
          ) : role === "supplier" ? (
            <Link href="/supplier" className={buttonClass("primary", "sm")}>
              <Store className="size-4" />
              {t("supplierPortal")}
            </Link>
          ) : role === "admin" ? (
            <Link href="/admin" className={buttonClass("primary", "sm")}>
              <LayoutDashboard className="size-4" />
              {t("admin")}
            </Link>
          ) : (
            <>
              {live && user ? (
                <Link href="/account" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
                  {t("account")}
                </Link>
              ) : (
                <Link href="/login" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
                  {t("login")}
                </Link>
              )}
              <Link href="/join" className={buttonClass("accent", "sm")}>
                {t("join")}
              </Link>
            </>
          )}
          {live && user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label={t("signOut")}
              title={t("signOut")}
              className="rounded-full p-2.5 text-muted hover:bg-navy-50 hover:text-ink"
            >
              <LogOut className="size-5" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
