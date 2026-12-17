import { Droplets } from "lucide-react";
import { cn } from "@/lib/utils";

export const PLATFORM_NAME = "ALARCO CLUB";

export function Brand({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-full",
          light ? "bg-white/10 text-emerald-500" : "bg-navy-800 text-emerald-500",
        )}
      >
        <Droplets className="size-5" />
      </span>
      <span
        className={cn(
          "text-[13px] font-extrabold tracking-[0.14em] sm:text-[15px] sm:tracking-[0.18em]",
          light ? "text-white" : "text-navy-900",
        )}
      >
        ALARCO <span className="font-medium opacity-70">CLUB</span>
      </span>
    </span>
  );
}
