import type { Metadata } from "next";
import { LegalPageView } from "@/components/legal-page";
import { LEGAL } from "@/content/legal";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const page = LEGAL["quality-policy"];
  return pageMeta({ locale, path: "/quality-policy", title: page.title[locale], description: page.description[locale] });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  return <LegalPageView locale={locale} slug="quality-policy" />;
}
