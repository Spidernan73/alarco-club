"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, Copy, Info } from "lucide-react";
import { claimRedirect, type RedirectInfo } from "@/lib/live";
import { buildOutboundUrl } from "@/lib/offer-helpers";
import { useStore } from "@/lib/store";
import { Brand } from "@/components/brand";
import { SupplierLogo } from "@/components/offers/offer-visual";
import { buttonClass } from "@/components/ui/button";

/**
 * Outbound redirect. In production this is a route handler that logs the
 * click and answers with a 302. The demo stops here because the partner
 * e-shops are fictional, and shows the exact URL that would open.
 */
export function GoScreen({ claimId }: { claimId: string }) {
  const { live } = useStore();
  return live ? <LiveGo claimId={claimId} /> : <DemoGo claimId={claimId} />;
}

/**
 * Live redirect: the server returns the destination for the member's own
 * claim and records the click, then the browser moves on to the e-shop.
 */
function LiveGo({ claimId }: { claimId: string }) {
  const t = useTranslations("go");
  const { hydrated, user } = useStore();
  const [info, setInfo] = useState<RedirectInfo | null | undefined>(undefined);
  const asked = useRef(false);

  useEffect(() => {
    if (!hydrated || asked.current) return;
    if (!user) return; // the session may still be loading in this new tab
    asked.current = true;
    void claimRedirect(claimId).then(setInfo);
  }, [hydrated, user, claimId]);

  // The seeded demo partners live on example.com: show the link instead of leaving
  const isDemoTarget = info ? new URL(info.url).hostname.endsWith("example.com") : false;

  useEffect(() => {
    if (!info || isDemoTarget) return;
    const timer = window.setTimeout(() => window.location.replace(info.url), 900);
    return () => window.clearTimeout(timer);
  }, [info, isDemoTarget]);

  if (!info) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6 text-center text-muted">
        {info === null || (hydrated && !user) ? t("missing") : "…"}
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-navy-900 p-6 text-white">
      <Brand light />
      <div className="mt-10 w-full max-w-md rounded-[2rem] bg-surface p-7 text-ink shadow-lift">
        <h1 className="text-center text-xl font-extrabold text-navy-900">
          {t("title", { supplier: info.supplierName })}
        </h1>
        {info.code ? (
          <div className="mt-5 rounded-2xl border border-dashed border-emerald-500 bg-emerald-50 px-4 py-3.5 text-center">
            <span className="block text-xs font-bold text-muted uppercase">{t("yourCode")}</span>
            <span className="font-mono text-lg font-bold tracking-widest text-navy-900">{info.code}</span>
          </div>
        ) : null}
        {isDemoTarget ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-navy-50 p-3.5 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">{t("demoTitle")}</p>
              <p className="mt-1">{t("demoText")}</p>
              <p className="mt-2 font-mono text-xs break-all text-navy-700">{info.url}</p>
            </div>
          </div>
        ) : null}
        <a href={info.url} rel="noopener noreferrer" className={buttonClass("primary", "lg", "mt-5 w-full")}>
          {t("continue")}
          <ArrowRight className="size-5" />
        </a>
      </div>
    </div>
  );
}

function DemoGo({ claimId }: { claimId: string }) {
  const t = useTranslations("go");
  const { claims, offers, suppliers, trackClick, hydrated } = useStore();
  const claim = claims.find((c) => c.id === claimId);
  const offer = offers.find((o) => o.id === claim?.offerId);
  const supplier = suppliers.find((s) => s.id === offer?.supplierId);
  const tracked = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!hydrated || !offer || tracked.current) return;
    tracked.current = true;
    trackClick(offer.id);
  }, [hydrated, offer, trackClick]);

  if (!claim || !offer) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6 text-center text-muted">
        {hydrated ? t("missing") : "…"}
      </div>
    );
  }

  const url = buildOutboundUrl(offer, supplier, claim.code);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-navy-900 p-6 text-white">
      <Brand light />
      <div className="mt-10 w-full max-w-md rounded-[2rem] bg-surface p-7 text-ink shadow-lift">
        <div className="flex items-center justify-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-navy-800 text-xs font-extrabold tracking-wider text-emerald-500">
            AC
          </span>
          <ArrowRight className="size-6 animate-pulse text-muted" />
          {supplier ? (
            <SupplierLogo initials={supplier.initials} hue={supplier.hue} className="size-14 text-base" />
          ) : null}
        </div>
        <h1 className="mt-6 text-center text-xl font-extrabold text-navy-900">
          {t("title", { supplier: supplier?.name ?? "" })}
        </h1>

        {claim.code ? (
          <button
            type="button"
            onClick={() =>
              void navigator.clipboard
                .writeText(claim.code!)
                .then(() => setCopied(true))
                .catch(() => {})
            }
            className="mt-5 flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-emerald-500 bg-emerald-50 px-4 py-3.5"
          >
            <span className="text-left">
              <span className="block text-xs font-bold text-muted uppercase">{t("yourCode")}</span>
              <span className="font-mono text-lg font-bold tracking-widest text-navy-900">{claim.code}</span>
            </span>
            {copied ? <Check className="size-5 text-emerald-700" /> : <Copy className="size-5 text-emerald-700" />}
          </button>
        ) : null}

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-navy-50 p-3.5 text-sm text-muted">
          <Info className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold text-ink">{t("demoTitle")}</p>
            <p className="mt-1">{t("demoText")}</p>
            <p className="mt-2 font-mono text-xs break-all text-navy-700">{url}</p>
          </div>
        </div>

        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg", "mt-5 w-full")}>
          {t("continue")}
          <ArrowRight className="size-5" />
        </a>
      </div>
    </div>
  );
}
