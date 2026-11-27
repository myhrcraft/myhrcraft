import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { verifySignature } from "@/lib/signed";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string; slug: string }>;

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The signed link comes from the lead form, so the email gate cannot be skipped by guessing a URL. */
export default async function TemplateView({ params, searchParams }: { params: Params; searchParams: Promise<{ sig?: string }> }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { sig } = await searchParams;
  if (!verifySignature(`template:${slug}`, sig)) redirect(`/${locale}/templates/${slug}`);
  const template = await db.templateDoc.findFirst({ where: { slug, published: true } });
  if (!template) notFound();
  return (
    <div className="wrap section">
      <div className="no-print mb-6">
        <PrintButton label={locale === "bn" ? "প্রিন্ট করুন বা PDF হিসেবে সংরক্ষণ করুন" : "Print or save as PDF"} />
      </div>
      <h1 className="section-title">{tr(locale, template.titleEn, template.titleBn)}</h1>
      <div className="prose-hr mt-6" dangerouslySetInnerHTML={{ __html: renderMarkdown(tr(locale, template.bodyEn, template.bodyBn)) }} />
    </div>
  );
}
