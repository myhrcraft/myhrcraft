import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadForm } from "@/components/forms/lead-form";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const revalidate = 600;

type Params = Promise<{ locale: string; slug: string }>;

const COPY = {
  en: { back: "All templates", submit: "Download free checklist", templateSubmit: "Open the template", ready: "Your template is ready.", readyBody: "Use the button below to open it.", note: "We will also send you the monthly HR brief only if you subscribe separately." },
  bn: { back: "সব টেমপ্লেট", submit: "ফ্রি চেকলিস্ট ডাউনলোড করুন", templateSubmit: "টেমপ্লেট খুলুন", ready: "আপনার টেমপ্লেট প্রস্তুত।", readyBody: "নিচের বাটনে চাপ দিয়ে খুলুন।", note: "আলাদাভাবে সাবস্ক্রাইব করলেই শুধু মাসিক HR ব্রিফ পাঠানো হবে।" },
};

async function load(slug: string) {
  return db.templateDoc.findFirst({ where: { slug, published: true } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const template = await load(slug);
  if (!template) return {};
  return pageMeta({ locale, path: `/templates/${slug}`, title: tr(locale, template.titleEn, template.titleBn), description: tr(locale, template.descEn, template.descBn) });
}

export default async function TemplatePage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const template = await load(slug);
  if (!template) notFound();
  const c = COPY[locale];
  const dict = getDict(locale);
  const isChecklist = slug.includes("checklist");
  return (
    <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16">
      <div className="lg:col-span-7">
        <Link href={`/${locale}/templates`} className="link text-sm">{c.back}</Link>
        <h1 className="display mt-4">{tr(locale, template.titleEn, template.titleBn)}</h1>
        <p className="lede mt-4">{tr(locale, template.descEn, template.descBn)}</p>
      </div>
      <div className="tile h-auto lg:col-span-9">
        <LeadForm
          locale={locale}
          dict={dict.form}
          kind="TEMPLATE"
          source={`template:${slug}`}
          fields={["company"]}
          hidden={{ template: slug }}
          submit={isChecklist ? c.submit : c.templateSubmit}
          successTitle={c.ready}
          successBody={c.readyBody}
          reassurance={c.note}
        />
      </div>
    </div>
  );
}
