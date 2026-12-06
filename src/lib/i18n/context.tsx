"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import type { Locale } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  dictionaries,
  getDictionary,
  type Dictionary,
} from "./dictionaries";
import {
  getLanguageMeta,
  isValidLocaleCode,
  type IndianLanguageMeta,
  type TextDirection,
} from "./languages";

interface LocaleContextValue {
  locale: Locale;
  languageMeta: IndianLanguageMeta;
  dir: TextDirection;
  setLocale: (next: Locale) => void;
  t: Dictionary;
}

const defaultMeta = getLanguageMeta("en");

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  languageMeta: defaultMeta,
  dir: "ltr",
  setLocale: () => {},
  t: dictionaries.en,
});

const STORAGE_KEY = "hastkala_locale";
const LOCALE_EVENT = "hastkala-locale-change";

function subscribeLocale(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function readClientLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLocaleCode(saved)) {
      return saved as Locale;
    }
  } catch {
    // Ignore storage access errors
  }
  return "en";
}

function applyDocumentLocaleAttributes(code: string) {
  if (typeof document === "undefined") return;
  const meta = getLanguageMeta(code);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.direction;
}

export function LocaleProvider({
  children,
  initialLocale = "en",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    readClientLocale,
    () => initialLocale
  );

  const languageMeta = getLanguageMeta(locale);

  useEffect(() => {
    applyDocumentLocaleAttributes(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const safeNext = isValidLocaleCode(next) ? next.trim() : "en";
    try {
      window.localStorage.setItem(STORAGE_KEY, safeNext);
      document.cookie = `${STORAGE_KEY}=${encodeURIComponent(
        safeNext
      )}; path=/; max-age=31536000; SameSite=Lax`;
      applyDocumentLocaleAttributes(safeNext);
      window.dispatchEvent(new Event(LOCALE_EVENT));
    } catch {
      // Ignore storage access errors
    }

    // Best-effort profile persistence for signed-in users
    if (isSupabaseConfigured()) {
      void (async () => {
        try {
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.user?.id) {
            await supabase
              .from("profiles")
              .update({ preferred_locale: safeNext })
              .eq("id", session.user.id);
          }
        } catch {
          // Non-blocking
        }
      })();
    }
  }, []);

  return (
    <LocaleContext.Provider
      value={{
        locale,
        languageMeta,
        dir: languageMeta.direction,
        setLocale,
        t: getDictionary(locale),
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
