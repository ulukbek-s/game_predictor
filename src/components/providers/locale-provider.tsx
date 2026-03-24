"use client";

import * as React from "react";
import {
  DEFAULT_LOCALE,
  getMessage,
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
  type Locale,
  type TranslationKey,
} from "@/i18n/messages";
import { getBrowserSupabase } from "@/lib/supabase/client";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>(DEFAULT_LOCALE);
  const [profileLocaleLoaded, setProfileLocaleLoaded] = React.useState(false);

  React.useEffect(() => {
    const fromStorage = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (fromStorage === "ru" || fromStorage === "en") {
      setLocaleState(fromStorage);
      return;
    }

    const browser = navigator.language?.toLowerCase() ?? "en";
    if (browser.startsWith("ru")) {
      setLocaleState("ru");
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    async function loadProfileLocale() {
      const supabase = getBrowserSupabase();
      if (!supabase) {
        setProfileLocaleLoaded(true);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setProfileLocaleLoaded(true);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("notification_prefs")
        .eq("id", user.id)
        .maybeSingle();

      const fromProfile = data?.notification_prefs?.locale;
      if (!cancelled && (fromProfile === "ru" || fromProfile === "en")) {
        setLocaleState(fromProfile);
        window.localStorage.setItem(LOCALE_STORAGE_KEY, fromProfile);
        document.cookie = `${LOCALE_COOKIE_KEY}=${fromProfile}; path=/; max-age=31536000`;
      }
      if (!cancelled) {
        setProfileLocaleLoaded(true);
      }
    }

    void loadProfileLocale();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    document.cookie = `${LOCALE_COOKIE_KEY}=${next}; path=/; max-age=31536000`;

    const supabase = getBrowserSupabase();
    if (!supabase) return;

    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("notification_prefs")
        .eq("id", user.id)
        .maybeSingle();

      const currentPrefs =
        data?.notification_prefs && typeof data.notification_prefs === "object" ? data.notification_prefs : {};

      await supabase
        .from("profiles")
        .update({
          notification_prefs: {
            ...currentPrefs,
            locale: next,
          },
        })
        .eq("id", user.id);
    })();
  }, []);

  const t = React.useCallback(
    (key: TranslationKey) => {
      return getMessage(locale, key);
    },
    [locale]
  );

  if (!profileLocaleLoaded) {
    return null;
  }

  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = React.useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
