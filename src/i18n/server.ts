import { cookies } from "next/headers";
import { DEFAULT_LOCALE, getMessage, LOCALE_COOKIE_KEY, type Locale, type TranslationKey } from "@/i18n/messages";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const v = cookieStore.get(LOCALE_COOKIE_KEY)?.value;
  return v === "ru" || v === "en" ? v : DEFAULT_LOCALE;
}

export async function getServerT() {
  const locale = await getServerLocale();
  return (key: TranslationKey) => getMessage(locale, key);
}
