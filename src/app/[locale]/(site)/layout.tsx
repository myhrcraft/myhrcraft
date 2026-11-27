import type { ReactNode } from "react";
import { WhatsAppFloat } from "@/components/page-cta";
import { PreviewBar } from "@/components/preview-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { resolveLocale } from "@/lib/i18n";
import { JsonLd, organizationLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const settings = await getSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-40 btn btn-primary btn-sm">
        {locale === "bn" ? "মূল অংশে যান" : "Skip to content"}
      </a>
      <PreviewBar locale={locale} />
      <SiteHeader locale={locale} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter locale={locale} settings={settings} />
      <WhatsAppFloat locale={locale} settings={settings} />
      <JsonLd data={organizationLd(settings)} />
    </>
  );
}
