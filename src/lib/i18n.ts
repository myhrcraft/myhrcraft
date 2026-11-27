import { notFound } from "next/navigation";

export const locales = ["en", "bn"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Resolves the `[locale]` route param; anything else is a 404. */
export async function resolveLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

/** Bilingual string with a fallback, for database fields that may only exist in one language. */
export function tr(locale: Locale, en: string | null | undefined, bn: string | null | undefined): string {
  return (locale === "bn" ? bn || en : en || bn) ?? "";
}

const intlLocale = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-GB");

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export function formatBdt(locale: Locale, value: number): string {
  return `৳${formatNumber(locale, value)}`;
}

export function formatDate(locale: Locale, value: Date | string, withTime = false): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  }).format(new Date(value));
}

/** Calendar day in Bangladesh time as YYYY-MM-DD. Daily unlocks and streaks use this. */
export function dhakaDay(value: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

/** Midnight in Bangladesh (UTC+6, no daylight saving) for a YYYY-MM-DD day. */
export function dhakaMidnight(day: string): Date {
  return new Date(`${day}T00:00:00+06:00`);
}
