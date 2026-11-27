import type { Metadata } from "next";
import { FOUNDER } from "@/content/founder";
import type { Locale } from "@/lib/i18n";

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** One @id for the founder, so every page's structured data points at the same person. */
export const founderLdId = () => `${siteUrl()}/#${FOUNDER.anchor}`;

interface MetaInput {
  locale: Locale;
  /** Path after the locale, starting with a slash; empty for the home page. */
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
  /** Set to false when the page only exists in the current language. */
  bilingual?: boolean;
  image?: string | null;
  type?: "website" | "article" | "profile";
}

export function pageMeta(input: MetaInput): Metadata {
  const { locale, path, title, description, noindex, bilingual = true, image, type = "website" } = input;
  const canonical = `/${locale}${path}`;
  return {
    title,
    description: description.slice(0, 155),
    alternates: {
      canonical,
      ...(bilingual ? { languages: { en: `/en${path}`, bn: `/bn${path}`, "x-default": `/en${path}` } } : {}),
    },
    openGraph: {
      title,
      description: description.slice(0, 155),
      url: canonical,
      siteName: "MYHRCRAFT",
      type,
      locale: locale === "bn" ? "bn_BD" : "en_GB",
      ...(image ? { images: [image] } : {}),
    },
    robots: noindex ? { index: false, follow: false } : undefined,
  };
}

export function JsonLd({ data }: { data: object | object[] }) {
  // "<" is escaped so that content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function breadcrumbLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteUrl()}/${locale}${item.path}`,
    })),
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function organizationLd(settings: { phone?: string; email?: string; addressEn?: string; linkedin?: string; facebook?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "MYHRCRAFT",
    url: siteUrl(),
    logo: `${siteUrl()}/icon.svg`,
    founder: { "@type": "Person", "@id": founderLdId(), name: FOUNDER.name.en, sameAs: [FOUNDER.linkedin] },
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.addressEn ? { address: settings.addressEn } : {}),
    sameAs: [settings.linkedin, settings.facebook].filter(Boolean),
  };
}
