import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "emerald" | "navy" | "gold" | "red" | "amber";

const tones: Record<Tone, string> = {
  neutral: "bg-navy-50 text-muted",
  emerald: "bg-emerald-50 text-emerald-700",
  navy: "bg-navy-800 text-white",
  gold: "bg-gold-100 text-gold-600",
  red: "bg-red-50 text-red-700",
  amber: "bg-amber-50 text-amber-700",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
