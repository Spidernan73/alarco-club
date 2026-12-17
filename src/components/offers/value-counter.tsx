"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { usePublicOffers } from "@/lib/store";
import { formatMoney } from "@/lib/utils";

/** Total estimated savings across live offers, with a count-up animation. */
export function ValueCounter({ className }: { className?: string }) {
  const locale = useLocale();
  const offers = usePublicOffers();
  const total = offers.reduce((sum, o) => sum + o.estSavingsCents, 0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1200);
      setShown(Math.round(total * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [total]);

  return (
    <span className={className}>
      {formatMoney(Math.floor(shown / 100) * 100, locale)}
    </span>
  );
}
