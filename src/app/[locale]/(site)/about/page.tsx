import { SplitSection } from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { EndCta } from "@/components/page-cta";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { FounderHero, FounderProfile, founderLd } from "@/components/founder";
import { FOUNDER } from "@/content/founder";
import { JsonLd, breadcrumbLd, founderLdId, pageMeta, siteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

const COPY = {
  en: {
    title: "About MYHRCRAFT and Founder Md. Emdadul Karim",
    desc: "Md. Emdadul Karim, founder of MYHRCRAFT: HR & OD consultant in Dhaka with 20+ years in HR at Bata, Walton and Lotto. KPI, PMS and succession specialist.",
    h1: "We help companies get HR right, and train the people who keep it right",
    body: "MYHRCRAFT works on both sides of the same problem. Companies need HR that is lawful, fair and practical. HR professionals need skills they can prove. So we do the consulting work, teach what we learn from it, and certify people against a standard anyone can check.",
    beliefsTitle: "What we hold ourselves to",
    beliefs: [
      { t: "Written, not vague", b: "Fixed fees, agreed scope and deliverables you can hold in your hand." },
      { t: "Bangla and English", b: "HR guidance that works for the people it applies to, in the language they use at work." },
      { t: "Provable skills", b: "Graded tasks and exams, and certificates anyone can verify in seconds." },
    ],
    teamTitle: "Our trainers",
    quality: "Read our quality policy",
    primary: "Meet us: book a call",
    endTitle: "Let's talk about your HR",
  },
  bn: {
    title: "MYHRCRAFT ও প্রতিষ্ঠাতা মো. এমদাদুল করিম সম্পর্কে",
    desc: "MYHRCRAFT-এর প্রতিষ্ঠাতা মো. এমদাদুল করিম: ঢাকার HR ও OD কনসালট্যান্ট, মানবসম্পদে ২০+ বছর, বাটা, ওয়ালটন ও লোটোতে HR নেতৃত্ব; KPI ও PMS বিশেষজ্ঞ।",
    h1: "আমরা প্রতিষ্ঠানকে সঠিক HR গড়তে সহায়তা করি, আর যাঁরা তা ধরে রাখেন তাঁদের প্রশিক্ষণ দিই",
    body: "MYHRCRAFT একই সমস্যার দুই দিকেই কাজ করে। প্রতিষ্ঠানের দরকার আইনসম্মত, ন্যায্য ও বাস্তবসম্মত HR। HR পেশাজীবীদের দরকার এমন দক্ষতা যা তাঁরা প্রমাণ করতে পারেন। তাই আমরা কনসালটিং করি, সেখান থেকে যা শিখি তা শেখাই, এবং এমন মানে সনদ দিই যা যে কেউ যাচাই করতে পারেন।",
    beliefsTitle: "আমরা যা মেনে চলি",
    beliefs: [
      { t: "অস্পষ্ট নয়, লিখিত", b: "নির্ধারিত ফি, সম্মত কাজের পরিধি এবং হাতে নেওয়ার মতো ডেলিভারেবল।" },
      { t: "বাংলা ও ইংরেজি", b: "যাঁদের জন্য প্রযোজ্য তাঁদের কাজের ভাষায় HR নির্দেশনা।" },
      { t: "প্রমাণযোগ্য দক্ষতা", b: "মূল্যায়িত কাজ ও পরীক্ষা, এবং কয়েক সেকেন্ডে যাচাইযোগ্য সনদ।" },
    ],
    teamTitle: "আমাদের প্রশিক্ষক",
    quality: "আমাদের কোয়ালিটি পলিসি পড়ুন",
    primary: "সরাসরি কথা বলুন: কল বুক করুন",
    endTitle: "আপনার HR নিয়ে কথা বলা যাক",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/about", title: COPY[locale].title, description: COPY[locale].desc, image: FOUNDER.ogImage, type: "profile" });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, trainers] = await Promise.all([
    getSettings(),
    db.user.findMany({ where: { role: "TRAINER", handle: { not: null } }, select: { name: true, handle: true, titleEn: true, titleBn: true } }),
  ]);
  return (
    <>
      <JsonLd
        data={[
          founderLd(locale),
          { "@context": "https://schema.org", "@type": "AboutPage", name: c.title, description: c.desc, url: `${siteUrl()}/${locale}/about`, mainEntity: { "@id": founderLdId() } },
          breadcrumbLd(locale, [{ name: "MYHRCRAFT", path: "" }, { name: c.title, path: "/about" }]),
        ]}
      />
      <FounderHero
        locale={locale}
        title={c.h1}
        sub={c.body}
        actions={
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href={`/${locale}/book`} className="btn btn-primary" data-cta="about_hero_book">{c.primary}</Link>
            <Link href={`/${locale}/quality-policy`} className="link" data-cta="about_quality">{c.quality}</Link>
          </div>
        }
      />
      <FounderProfile locale={locale} />
      <SplitSection title={c.beliefsTitle}>
        <ul className="border-b border-line">
          {c.beliefs.map((belief) => (
            <li key={belief.t} className="grid gap-1 border-t border-line py-5 md:grid-cols-[1fr_2fr] md:gap-8">
              <h3 className="text-xl">{belief.t}</h3>
              <p className="text-muted">{belief.b}</p>
            </li>
          ))}
        </ul>
      </SplitSection>
      {trainers.length > 0 && (
        <section className="wrap pb-16">
          <h2 className="section-title">{c.teamTitle}</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {trainers.map((trainer) => (
              <li key={trainer.handle}>
                <Link href={`/${locale}/authors/${trainer.handle}`} className="tile min-h-[10rem]">
                  <span className="block text-xl">{trainer.name}</span>
                  <span className="block text-sm text-muted">{tr(locale, trainer.titleEn, trainer.titleBn)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <EndCta locale={locale} settings={settings} heading={c.endTitle} primary={{ href: "/book", label: c.primary, id: "about_book_call" }} />
    </>
  );
}
