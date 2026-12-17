"use client";

import { useState } from "react";
import type { I18nText } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Input, Textarea } from "./form";

/** One translatable field with ΕΛ / EN tabs. Greek is required, English optional. */
export function I18nField({
  label,
  value,
  onChange,
  multiline,
  required,
}: {
  label: string;
  value: I18nText;
  onChange: (value: I18nText) => void;
  multiline?: boolean;
  required?: boolean;
}) {
  const [lang, setLang] = useState<"el" | "en">("el");
  const Control = multiline ? Textarea : Input;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink">{label}</span>
        <span className="flex rounded-full bg-navy-50 p-0.5 text-[11px] font-bold">
          {(["el", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={cn(
                "rounded-full px-2.5 py-1 transition-colors",
                lang === l ? "bg-navy-800 text-white" : "text-muted",
              )}
            >
              {l === "el" ? "ΕΛ" : "EN"}
              {l === "en" && !value.en ? <span className="ml-1 text-amber-600">•</span> : null}
            </button>
          ))}
        </span>
      </div>
      <Control
        aria-label={`${label} (${lang})`}
        required={required && lang === "el"}
        value={(lang === "el" ? value.el : value.en) ?? ""}
        onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
      />
    </div>
  );
}
