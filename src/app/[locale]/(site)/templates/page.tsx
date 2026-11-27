import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import { FileText } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { EndCta } from "@/components/page-cta";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 600;

const COPY = {
  en: {
    title: "Free HR templates for Bangladesh",
    desc: "Free HR templates and checklists for Bangladeshi companies: appointment letters, policies, compliance checklists and more.",
    h1: "Free HR templates",
    sub: "Checklists and formats you can adapt. Enter your email to open any of them.",
    empty: "Templates are on the way.",
    endTitle: "Need these adapted to your company?",
    endBody: "We can review and tailor your HR documents.",
    primary: "Book a free HR check",
  },
  bn: {
    title: "বাংলাদেশের জন্য ফ্রি HR টেমপ্লেট",
    desc: "বাংলাদেশি প্রতিষ্ঠানের জন্য ফ্রি HR টেমপ্লেট ও চেকলিস্ট: নিয়োগপত্র, নীতিমালা, কমপ্লায়েন্স চেকলিস্ট ও আরও অনেক কিছু।",
    h1: "ফ্রি HR টেমপ্লেট",
    sub: "চেকলিস্ট ও ফরম্যাট, যা আপনি নিজের মতো সাজিয়ে নিতে পারবেন। যেকোনোটি খুলতে ইমেইল দিন।",
    empty: "টেমপ্লেট আসছে।",
    endTitle: "আপনার প্রতিষ্ঠানের মতো করে সাজাতে চান?",
    endBody: "আমরা আপনার HR নথি পর্যালোচনা করে উপযোগী করে দিতে পারি।",
    primary: "ফ্রি HR চেক বুক করুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/templates", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function TemplatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, templates] = await Promise.all([
    getSettings(),
    db.templateDoc.findMany({ where: { published: true }, orderBy: { createdAt: "asc" } }),
  ]);
  return (
    <>
      <PageHero photo={PHOTOS.avenue} title={c.h1} sub={c.sub} />
      <section className="wrap section">
        {templates.length === 0 ? (
          <p className="tile h-auto text-muted">{c.empty}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <li key={template.id}>
                <Link href={`/${locale}/templates/${template.slug}`} className="tile min-h-[15rem]">
                  <FileText size={32} className="flex-none text-accent" aria-hidden />
                  <span className="mt-8">
                    <span className="block text-xl">{tr(locale, template.titleEn, template.titleBn)}</span>
                    <span className="mt-1 block text-[0.9375rem] text-muted">{tr(locale, template.descEn, template.descBn)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <EndCta locale={locale} settings={settings} heading={c.endTitle} body={c.endBody} primary={{ href: "/book", label: c.primary, id: "templates_book_check" }} />
    </>
  );
}
