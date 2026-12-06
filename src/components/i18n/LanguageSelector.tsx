"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Globe, Check, Search } from "lucide-react";
import { EIGHTH_SCHEDULE_LANGUAGES } from "@/lib/i18n/languages";
import { useLocale } from "@/lib/i18n/context";

export function LanguageSelector({
  variant = "header",
  onSelectLocale,
}: {
  variant?: "header" | "compact";
  onSelectLocale?: (code: string) => void;
}) {
  const { locale, languageMeta, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EIGHTH_SCHEDULE_LANGUAGES;
    return EIGHTH_SCHEDULE_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.script.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.a11y.languageSelector}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={
          variant === "header"
            ? "inline-flex items-center gap-1.5 rounded-full border border-cream/25 px-2.5 py-0.5 text-[11px] font-medium text-cream hover:bg-cream/10 transition"
            : "inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-cream px-2.5 py-1 text-xs font-medium text-earthy hover:border-terracotta transition"
        }
      >
        <Globe className="h-3 w-3 shrink-0" />
        <span className="max-w-24 truncate">{languageMeta.nativeName}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.a11y.languageSelector}
          className="absolute right-0 mt-2 w-72 rounded-2xl border border-border-warm bg-surface text-espresso shadow-2xl p-2.5 z-50"
        >
          <div className="relative mb-2">
            <Search className="h-3.5 w-3.5 text-clay absolute left-2.5 top-2.5" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 22 Indian languages..."
              aria-label="Search languages"
              className="w-full rounded-xl border border-border-warm bg-cream/60 pl-8 pr-3 py-1.5 text-xs text-espresso focus:outline-none focus:ring-1 focus:ring-terracotta"
            />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-0.5 pr-1">
            {filtered.map((lang) => {
              const selected = languageMeta.code === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setLocale(lang.code);
                    onSelectLocale?.(lang.code);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                    selected
                      ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                      : "hover:bg-cream text-espresso"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block truncate font-medium">
                      {lang.nativeName}
                    </span>
                    <span className="block text-[10px] text-clay truncate">
                      {lang.name} · {lang.script}
                      {lang.direction === "rtl" ? " · RTL" : ""}
                    </span>
                  </div>
                  {selected && (
                    <Check className="h-3.5 w-3.5 text-terracotta shrink-0" />
                  )}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-xs text-clay">
                No matching language found (active: {locale}).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
