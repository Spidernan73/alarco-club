import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

export function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-5">
      <span className="flex size-10 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
        <Icon className="size-5" />
      </span>
      <p className="mt-4 text-sm font-semibold text-muted">{label}</p>
      <p className="text-3xl font-extrabold tracking-tight text-navy-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

/** Minimal horizontal bar, used instead of a chart library in the MVP. */
export function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-50">
      <div className={className ?? "h-full rounded-full bg-emerald-500"} style={{ width: `${pct}%`, height: "100%" }} />
    </div>
  );
}
