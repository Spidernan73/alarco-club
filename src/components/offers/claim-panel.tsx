"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Copy, Crown, ExternalLink, Lock, LockOpen, Sparkles } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { getPathname } from "@/i18n/navigation";
import { useStore } from "@/lib/store";
import type { Claim, Offer } from "@/lib/types";
import { formatMoney } from "@/lib/utils";
import { Button, buttonClass } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The "Activate offer" flow: reveal + copy the code, then open the e-shop. */
export function ClaimPanel({ offer }: { offer: Offer }) {
  const t = useTranslations("claim");
  const locale = useLocale();
  const router = useRouter();
  const toast = useToast();
  const { role, canAccess, claims, claimOffer } = useStore();
  const [justClaimed, setJustClaimed] = useState<Claim | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isMember = role === "starter" || role === "vip";
  const unlocked = canAccess(offer);
  const mine = claims.filter((c) => c.offerId === offer.id);
  const current = justClaimed ?? mine.find((c) => c.status === "active") ?? null;
  const limitReached = mine.length >= offer.perMemberLimit;
  const outOfCodes = offer.outOfCodes ?? (offer.codeMode === "unique_pool" && offer.pool.length === 0);

  const goHref = (claim: Claim) =>
    getPathname({ href: `/go/${claim.id}`, locale });

  const activate = async () => {
    if (busy) return;
    // Open the tab in the same tap so mobile browsers do not block it, then
    // point it at the redirect once the claim exists.
    const tab = window.open("", "_blank");
    setBusy(true);
    const result = await claimOffer(offer.id).catch(
      () => ({ ok: false, reason: "unavailable" }) as const,
    );
    setBusy(false);
    if (!result.ok) {
      tab?.close();
      setError(t(`errors.${result.reason}`));
      return;
    }
    setError(null);
    setJustClaimed(result.claim);
    if (tab) {
      tab.opener = null;
      tab.location.href = goHref(result.claim);
    }
    if (result.claim.code) {
      void copyText(result.claim.code).then((ok) => ok && toast(t("copied")));
    }
  };

  // Guests, lower tiers, suppliers and admins see the locked state
  if (!isMember || !unlocked) {
    const needsUpgrade = role === "starter";
    const preview = role === "admin" || role === "supplier";
    return (
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("codeLabel")}</p>
        <div className="relative mt-2 overflow-hidden rounded-2xl border border-dashed border-navy-100 bg-navy-50 px-4 py-4">
          <p className="text-center font-mono text-2xl font-bold tracking-[0.3em] text-navy-800 blur-[7px] select-none" aria-hidden>
            XXXX-XXXX
          </p>
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1.5 text-xs font-bold text-white">
              <Lock className="size-3.5" />
              {t("locked")}
            </span>
          </span>
        </div>

        {preview ? (
          <p className="mt-4 rounded-2xl bg-navy-50 p-3 text-sm text-muted">{t("previewOnly")}</p>
        ) : (
          <>
            <Button variant="accent" size="lg" className="mt-5 w-full" onClick={() => setGateOpen(true)}>
              <LockOpen className="size-5" />
              {t("activate")}
            </Button>
            <p className="mt-3 text-center text-sm text-muted">
              {needsUpgrade ? t("gate.upgradeHint") : t("gate.guestHint")}
            </p>
          </>
        )}

        <Modal
          open={gateOpen}
          onClose={() => setGateOpen(false)}
          title={needsUpgrade ? t("gate.upgradeTitle") : t("gate.guestTitle")}
          closeLabel={t("close")}
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            {needsUpgrade ? <Crown className="size-7" /> : <Lock className="size-7" />}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {needsUpgrade
              ? t("gate.upgradeText")
              : t("gate.guestText", { amount: formatMoney(offer.estSavingsCents, locale) })}
          </p>
          <Button
            variant="accent"
            size="lg"
            className="mt-6 w-full"
            onClick={() => router.push(needsUpgrade ? "/account/membership/upgrade" : "/join")}
          >
            {needsUpgrade ? t("gate.upgradeCta") : t("gate.guestCta")}
          </Button>
          {!needsUpgrade ? (
            <Link href="/login" className="mt-3 block text-center text-sm font-semibold text-navy-700 hover:underline">
              {t("gate.login")}
            </Link>
          ) : null}
        </Modal>
      </div>
    );
  }

  // Member with an active claim: show the code
  if (current) {
    return (
      <div className="rounded-3xl border border-emerald-100 bg-surface p-6 shadow-card">
        <p className="flex items-center gap-2 text-sm font-bold text-emerald-700">
          <span className="animate-pop flex size-6 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check className="size-4" />
          </span>
          {justClaimed ? t("activatedNow") : t("alreadyActive")}
        </p>

        {current.code ? (
          <>
            <p className="mt-5 text-xs font-bold tracking-wider text-muted uppercase">{t("codeLabel")}</p>
            <button
              type="button"
              onClick={() => void copyText(current.code!).then((ok) => ok && toast(t("copied")))}
              className="group mt-2 flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-emerald-500 bg-emerald-50 px-4 py-4"
              aria-label={t("copy")}
            >
              <span
                key={current.id}
                className={
                  "font-mono text-xl font-bold tracking-[0.12em] text-navy-900 sm:text-2xl " +
                  (justClaimed ? "animate-reveal" : "")
                }
              >
                {current.code}
              </span>
              <Copy className="size-5 shrink-0 text-emerald-700 transition-transform group-hover:scale-110" />
            </button>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">{t("noCode")}</p>
        )}

        <a
          href={goHref(current)}
          target="_blank"
          rel="noopener"
          className={buttonClass("primary", "lg", "mt-5 w-full")}
        >
          {t("goToShop")}
          <ExternalLink className="size-4.5" />
        </a>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-emerald-700">
          <Sparkles className="size-4" />
          {t("saved", { amount: formatMoney(current.estSavingsCents, locale) })}
        </p>
        <Link href="/account/wallet" className="mt-2 block text-center text-sm font-semibold text-navy-700 hover:underline">
          {t("inWallet")}
        </Link>
      </div>
    );
  }

  // Member who can activate
  return (
    <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
      <p className="text-xs font-bold tracking-wider text-muted uppercase">{t("codeLabel")}</p>
      <div className="mt-2 rounded-2xl border border-dashed border-navy-100 bg-navy-50 px-4 py-4 text-center">
        <p className="font-mono text-2xl font-bold tracking-[0.3em] text-navy-800/40">••••-••••</p>
      </div>
      <Button
        variant="accent"
        size="lg"
        className="mt-5 w-full"
        onClick={() => void activate()}
        disabled={limitReached || outOfCodes || busy}
      >
        <LockOpen className="size-5" />
        {t("activate")}
      </Button>
      <p className="mt-3 text-center text-sm text-muted">
        {limitReached ? t("errors.limit") : outOfCodes ? t("errors.out_of_codes") : t("hint")}
      </p>
      {error ? <p className="mt-2 text-center text-sm font-semibold text-red-700">{error}</p> : null}
    </div>
  );
}
