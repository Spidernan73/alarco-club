"use client";

import type { LucideIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface SectionNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: number;
}

/** Horizontal pills on mobile, sidebar on desktop. Used by account, supplier and admin. */
export function SectionNav({ items, title }: { items: SectionNavItem[]; title?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={title} className="lg:sticky lg:top-24 lg:self-start">
      {title ? (
        <p className="mb-3 hidden px-3 text-xs font-bold tracking-wider text-muted uppercase lg:block">{title}</p>
      ) : null}
      <ul className="flex gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-col lg:pb-0">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors lg:rounded-2xl",
                  active ? "bg-navy-800 text-white" : "bg-surface text-muted hover:text-ink lg:bg-transparent lg:hover:bg-navy-50",
                )}
              >
                <item.icon className={cn("size-4.5", active && "text-emerald-500")} />
                {item.label}
                {item.badge ? (
                  <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs font-bold", active ? "bg-white/15" : "bg-emerald-50 text-emerald-700")}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SectionLayout({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[230px_1fr] lg:gap-10">
      {nav}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
