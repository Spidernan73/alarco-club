import { Gift, Percent } from "lucide-react";
import type { Category, Offer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";

/**
 * Placeholder artwork generated from the category colour, used until
 * suppliers upload real photos to Supabase Storage in Step 3.
 */
export function OfferVisual({
  offer,
  category,
  className,
}: {
  offer: Offer;
  category?: Category;
  className?: string;
}) {
  const hue = category?.hue ?? 205;
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 55% 94%) 0%, hsl(${hue} 50% 86%) 100%)`,
      }}
      aria-hidden
    >
      <div
        className="absolute -right-10 -bottom-12 size-44 rounded-full opacity-60"
        style={{ background: `hsl(${hue} 55% 78%)` }}
      />
      <div
        className="absolute -top-8 -left-8 size-28 rounded-full opacity-50"
        style={{ background: `hsl(${hue} 60% 97%)` }}
      />
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: `hsl(${hue} 45% 32%)` }}
      >
        {offer.type === "voucher" ? (
          <Gift className="size-14" strokeWidth={1.25} />
        ) : offer.type === "store_coupon" ? (
          <Percent className="size-14" strokeWidth={1.25} />
        ) : (
          <CategoryIcon name={category?.icon ?? ""} className="size-14" strokeWidth={1.25} />
        )}
      </div>
    </div>
  );
}

export function SupplierLogo({
  initials,
  hue,
  className,
}: {
  initials: string;
  hue: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold tracking-wide",
        className,
      )}
      style={{ background: `hsl(${hue} 45% 24%)`, color: `hsl(${hue} 70% 92%)` }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
