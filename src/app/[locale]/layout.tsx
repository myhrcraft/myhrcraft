import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import { CtaTracker } from "@/components/cta-tracker";
import { ConsentAnalytics } from "@/components/consent-analytics";
import { fontClasses } from "@/lib/fonts";
import { locales, resolveLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "MYHRCRAFT", template: "%s | MYHRCRAFT" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfdfc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a120d" },
  ],
};

// Pages render on first request and are then cached, so the build needs no database.
export function generateStaticParams() {
  return [] as { locale: (typeof locales)[number] }[];
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await resolveLocale(params);
  return (
    <html lang={locale} className={fontClasses}>
      <body className="min-h-dvh flex flex-col">
        {children}
        <CtaTracker locale={locale} />
        <ConsentAnalytics locale={locale} />
      </body>
    </html>
  );
}
