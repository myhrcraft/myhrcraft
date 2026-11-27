import { PHOTOS } from "@/lib/photos";
import { ArrowRight, Books, Coins, Scales, Target, TreeStructure } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { CtaPair, EndCta } from "@/components/page-cta";
import { PageHero, SplitSection } from "@/components/page-hero";
import { SERVICES } from "@/content/services";
import { formatNumber, resolveLocale } from "@/lib/i18n";
import { breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

const COPY = {
  en: {
    title: "HR consultancy in Bangladesh",
    desc: "HR policy manuals, organisation structure, salary structure, performance systems and Labour Act audits for Bangladeshi companies.",
    h1: "HR consultancy for companies in Bangladesh",
    sub: "Fixed-fee projects with named consultants, written deliverables and a clear plan from day one.",
    primary: "Book a free HR check",
    secondary: "Download the Labour Act checklist",
    reassure: "Free, 30 minutes, no obligation",
    howTitle: "How a project runs",
    how: [
      { t: "Free HR check", b: "A 30-minute call about your needs and pain points." },
      { t: "Proposal and quote", b: "Scope and a fixed fee in writing, with a 50% advance." },
      { t: "Delivery", b: "We review, interview, draft and hand over, with deadlines you can track." },
    ],
    inHouseTitle: "Need in-house training for your team?",
    inHouseBody: "We can run any of our HR courses as a private batch at your office.",
    inHouseCta: "Request in-house training",
    endTitle: "Start with one honest conversation",
    endBody: "Tell us what is going wrong with HR. We will tell you what we would fix first.",
    home: "Home",
  },
  bn: {
    title: "বাংলাদেশে HR কনসালটেন্সি",
    desc: "বাংলাদেশি প্রতিষ্ঠানের জন্য HR পলিসি ম্যানুয়াল, সাংগঠনিক কাঠামো, বেতন কাঠামো, পারফরম্যান্স ব্যবস্থা ও শ্রম আইন অডিট।",
    h1: "বাংলাদেশের প্রতিষ্ঠানের জন্য HR কনসালটেন্সি",
    sub: "নির্ধারিত ফি-র প্রকল্প, নির্দিষ্ট পরামর্শক, লিখিত ডেলিভারেবল এবং প্রথম দিন থেকেই স্পষ্ট পরিকল্পনা।",
    primary: "ফ্রি HR চেক বুক করুন",
    secondary: "শ্রম আইন চেকলিস্ট ডাউনলোড করুন",
    reassure: "ফ্রি, ৩০ মিনিট, কোনো বাধ্যবাধকতা নেই",
    howTitle: "একটি প্রকল্প যেভাবে চলে",
    how: [
      { t: "ফ্রি HR চেক", b: "আপনার প্রয়োজন ও সমস্যা নিয়ে ৩০ মিনিটের আলোচনা।" },
      { t: "প্রস্তাব ও মূল্য", b: "লিখিত কাজের পরিধি ও নির্ধারিত ফি, ৫০% অগ্রিমসহ।" },
      { t: "ডেলিভারি", b: "আমরা পর্যালোচনা, সাক্ষাৎকার, খসড়া ও হস্তান্তর করি, সময়সীমা আপনি অনুসরণ করতে পারবেন।" },
    ],
    inHouseTitle: "আপনার টিমের জন্য ইন-হাউস প্রশিক্ষণ দরকার?",
    inHouseBody: "আমাদের যেকোনো HR কোর্স আপনার অফিসে একটি ব্যক্তিগত ব্যাচ হিসেবে চালানো যায়।",
    inHouseCta: "ইন-হাউস প্রশিক্ষণের অনুরোধ করুন",
    endTitle: "একটি খোলামেলা আলোচনা দিয়ে শুরু করুন",
    endBody: "HR-এ কী সমস্যা হচ্ছে বলুন। আমরা জানাব আগে কী ঠিক করতাম।",
    home: "হোম",
  },
};

const ICONS = { book: Books, tree: TreeStructure, coins: Coins, target: Target, scales: Scales };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/consultancy", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function ConsultancyPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const settings = await getSettings();
  const primary = { href: "/book", label: c.primary, id: "consultancy_book_check" };
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, [{ name: c.home, path: "" }, { name: c.title, path: "/consultancy" }])} />
      <PageHero
        photo={PHOTOS.teamTable}
        crumbs={[{ label: c.home, href: `/${locale}` }, { label: c.title }]}
        title={c.h1}
        sub={c.sub}
        actions={<CtaPair locale={locale} primary={primary} secondary={{ href: "/templates/labour-act-checklist", label: c.secondary, id: "consultancy_checklist" }} reassurance={c.reassure} />}
      />

      <section className="wrap section">
        <ul className="grid gap-3 md:grid-cols-6">
          {SERVICES.map((service, index) => {
            const Icon = ICONS[service.icon];
            return (
              <li key={service.slug} className={index < 2 ? "md:col-span-3" : "md:col-span-2"}>
                <Link href={`/${locale}/consultancy/${service.slug}`} className="tile min-h-[18rem]">
                  <Icon size={32} className="text-accent" aria-hidden />
                  <h2 className="mt-10 text-2xl">{service.title[locale]}</h2>
                  <p className="mt-3 text-[0.9375rem] text-muted">{service.summary[locale]}</p>
                  <span className="tile-arrow"><ArrowRight size={24} aria-hidden /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-sunken">
        <SplitSection title={c.howTitle}>
          <ol className="grid gap-x-8 gap-y-8 md:grid-cols-3">
            {c.how.map((step, index) => (
              <li key={step.t} className="border-t border-ink pt-3">
                <p className="meta">{formatNumber(locale, index + 1)}</p>
                <h3 className="mt-8 text-xl">{step.t}</h3>
                <p className="mt-2 text-[0.9375rem] text-muted">{step.b}</p>
              </li>
            ))}
          </ol>
        </SplitSection>
      </section>

      <section className="wrap section grid gap-x-8 gap-y-6 lg:grid-cols-16 lg:items-end">
        <div className="lg:col-span-10">
          <h2 className="section-title">{c.inHouseTitle}</h2>
          <p className="mt-4 max-w-[52ch] text-muted">{c.inHouseBody}</p>
        </div>
        <div className="lg:col-span-6 lg:justify-self-end">
          <Link href={`/${locale}/offline-courses#in-house`} className="btn btn-secondary" data-cta="consultancy_in_house">{c.inHouseCta}</Link>
        </div>
      </section>

      <EndCta locale={locale} settings={settings} heading={c.endTitle} body={c.endBody} primary={primary} reassurance={c.reassure} />
    </>
  );
}
