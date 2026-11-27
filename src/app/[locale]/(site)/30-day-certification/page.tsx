import { CertificateShowcase } from "@/components/certificate-showcase";
import { CalendarCheck, Certificate, ChatsCircle, Flame, Trophy } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { ChipBoard, ChipMosaic, exampleStates } from "@/components/chip-board";
import { FaqList, HeroSplit, SplitSection } from "@/components/page-hero";
import { CtaPair, EndCta } from "@/components/page-cta";
import { db } from "@/lib/db";
import { formatBdt, formatDate, resolveLocale, tr } from "@/lib/i18n";
import { faqLd, JsonLd, pageMeta, siteUrl } from "@/lib/seo";
import { challengePrice, getSettings } from "@/lib/settings";

export const revalidate = 300;

const COPY = {
  en: {
    title: "30-Day HR Certification",
    desc: "One 10-15 minute HR lesson and one practical task a day for 30 days, then a graded capstone, a timed exam and a QR-verified certificate.",
    h1: "30 days to a certificate you can prove",
    sub: "One short lesson and one practical HR task a day. Finish all 30 chips to earn the MYHRCRAFT Certified HR Practitioner (30-Day) certificate.",
    primary: "Start my 30 days",
    secondary: "Try Day 1 free",
    legend: "Example of a learner on day 12",
    howTitle: "How your 30 days work",
    how: [
      { icon: CalendarCheck, t: "One chip opens each day", b: "A 10-15 minute video or reading plus one task, such as drafting an appointment letter." },
      { icon: Flame, t: "Keep your streak alive", b: "Submit the task to turn the chip blue and earn points. You get 48 hours to catch up on a missed chip." },
      { icon: Trophy, t: "Weekly quizzes", b: "Days 7, 14, 21 and 28 are quizzes. Pass to unlock the next week." },
      { icon: Certificate, t: "Capstone and final exam", b: "Two assessors grade your capstone on Day 29. Day 30 is a timed final exam." },
      { icon: ChatsCircle, t: "You are not alone", b: "Your batch gets a weekly live Q&A with the trainer and a private community group." },
    ],
    mapTitle: "What you cover",
    startTitle: "Choose how to start",
    cohort: "Join a monthly batch",
    selfPaced: "Start today, self-paced",
    selfBody: "Your first chip opens today. You get the same chips, quizzes, capstone and exam.",
    price: "Fee",
    priceSoon: "Enrolment opens soon. Try Day 1 free in the meantime.",
    faq: [
      { q: "How long does each day take?", a: "Most chips take 10-15 minutes to learn, plus the time for the task. The capstone on Day 29 takes longer." },
      { q: "What if I miss a day?", a: "You have 48 hours to catch up before your streak breaks. You can still submit a chip after that, without the streak credit." },
      { q: "Can my company enrol a team?", a: "Yes. Talk to us about a corporate batch and a group code." },
    ],
    faqTitle: "Questions people ask",
    endTitle: "See what a day feels like",
    endBody: "Day 1 is free, with no account needed.",
  },
  bn: {
    title: "৩০ দিনের HR সার্টিফিকেশন",
    desc: "৩০ দিন ধরে প্রতিদিন ১০-১৫ মিনিটের HR লেসন ও একটি ব্যবহারিক কাজ, তারপর মূল্যায়িত ক্যাপস্টোন, সময়সীমাবদ্ধ পরীক্ষা ও QR-যাচাইযোগ্য সনদ।",
    h1: "৩০ দিনে এমন সনদ, যা প্রমাণ করা যায়",
    sub: "দিনে একটি ছোট লেসন ও একটি ব্যবহারিক HR কাজ। ৩০টি চিপ শেষ করে অর্জন করুন MYHRCRAFT Certified HR Practitioner (30-Day) সনদ।",
    primary: "৩০ দিন শুরু করুন",
    secondary: "প্রথম দিন ফ্রি দেখুন",
    legend: "উদাহরণ: ১২তম দিনে একজন শিক্ষার্থী",
    howTitle: "আপনার ৩০ দিন যেভাবে চলবে",
    how: [
      { icon: CalendarCheck, t: "প্রতিদিন একটি চিপ খোলে", b: "১০-১৫ মিনিটের ভিডিও বা পড়া এবং একটি কাজ, যেমন নিয়োগপত্র তৈরি করা।" },
      { icon: Flame, t: "ধারা বজায় রাখুন", b: "কাজ জমা দিলে চিপ নীল হবে ও পয়েন্ট পাবেন। বাদ পড়া চিপ শেষ করতে ৪৮ ঘণ্টা সময় পাবেন।" },
      { icon: Trophy, t: "সাপ্তাহিক কুইজ", b: "৭, ১৪, ২১ ও ২৮তম দিনে কুইজ। পাশ করলে পরের সপ্তাহ খুলবে।" },
      { icon: Certificate, t: "ক্যাপস্টোন ও চূড়ান্ত পরীক্ষা", b: "২৯তম দিনে দুইজন মূল্যায়নকারী ক্যাপস্টোনে নম্বর দেন। ৩০তম দিনে সময়সীমাবদ্ধ পরীক্ষা।" },
      { icon: ChatsCircle, t: "আপনি একা নন", b: "আপনার ব্যাচ পাবে প্রশিক্ষকের সঙ্গে সাপ্তাহিক লাইভ প্রশ্নোত্তর ও একটি ব্যক্তিগত কমিউনিটি গ্রুপ।" },
    ],
    mapTitle: "যা শিখবেন",
    startTitle: "কীভাবে শুরু করবেন বেছে নিন",
    cohort: "মাসিক ব্যাচে যোগ দিন",
    selfPaced: "আজই শুরু করুন, নিজের গতিতে",
    selfBody: "আপনার প্রথম চিপ আজই খুলবে। একই চিপ, কুইজ, ক্যাপস্টোন ও পরীক্ষা পাবেন।",
    price: "ফি",
    priceSoon: "ভর্তি শিগগিরই শুরু হবে। এই সময়ে প্রথম দিন ফ্রি দেখুন।",
    faq: [
      { q: "প্রতিদিন কত সময় লাগে?", a: "বেশিরভাগ চিপ শিখতে ১০-১৫ মিনিট লাগে, সঙ্গে কাজের সময়। ২৯তম দিনের ক্যাপস্টোনে বেশি সময় লাগে।" },
      { q: "একদিন বাদ পড়লে কী হবে?", a: "ধারা ভাঙার আগে ৪৮ ঘণ্টা সময় পাবেন। এরপরও চিপ জমা দেওয়া যাবে, তবে ধারার কৃতিত্ব পাবেন না।" },
      { q: "আমার প্রতিষ্ঠান কি একটি টিম ভর্তি করতে পারবে?", a: "হ্যাঁ। কর্পোরেট ব্যাচ ও গ্রুপ কোডের জন্য আমাদের সঙ্গে কথা বলুন।" },
    ],
    faqTitle: "সাধারণ প্রশ্ন",
    endTitle: "একটি দিন কেমন, দেখে নিন",
    endBody: "প্রথম দিন ফ্রি, অ্যাকাউন্টও লাগবে না।",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/30-day-certification", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function ThirtyDayPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, cohorts] = await Promise.all([
    getSettings(),
    db.challengeCohort.findMany({ where: { startsOn: { gte: new Date() } }, orderBy: { startsOn: "asc" }, take: 3 }),
  ]);
  const price = challengePrice(settings);
  const previewCta = { href: "/30-day-certification/day-1", label: c.secondary, id: "thirty_day_preview" };
  const primary = price > 0 ? { href: "/30-day-certification#start", label: c.primary, id: "thirty_day_start" } : previewCta;

  return (
    <>
      <JsonLd
        data={[
          faqLd(c.faq),
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: c.title,
            description: c.desc,
            provider: { "@type": "Organization", name: "MYHRCRAFT", url: siteUrl() },
            ...(price > 0 ? { offers: { "@type": "Offer", category: "Paid", price, priceCurrency: "BDT" } } : {}),
            hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "P30D" },
          },
        ]}
      />
      <HeroSplit
        title={c.h1}
        sub={c.sub}
        actions={<CtaPair locale={locale} primary={primary} secondary={price > 0 ? previewCta : undefined} />}
        visual={<div className="p-3 md:p-4"><ChipMosaic locale={locale} states={exampleStates()} /></div>}
        caption={c.legend}
      />

      <section className="wrap section">
        <h2 className="section-title">{c.howTitle}</h2>
        <ul className="mt-8 grid gap-3 md:grid-cols-6">
          {c.how.map(({ icon: Icon, t, b }, index) => (
            <li key={t} className={index < 2 ? "md:col-span-3" : "md:col-span-2"}>
              <div className="tile">
                <Icon size={32} className="text-accent" aria-hidden />
                <h3 className="mt-8 text-xl">{t}</h3>
                <p className="mt-2 text-[0.9375rem] text-muted">{b}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line">
        <div className="wrap section">
          <h2 className="section-title mb-8">{c.mapTitle}</h2>
          <ChipBoard locale={locale} />
        </div>
      </section>

      <CertificateShowcase locale={locale} />

      <section id="start" className="bg-sunken">
        <div className="wrap section">
          <h2 className="section-title">{c.startTitle}</h2>
          {price > 0 ? (
            <>
              <p className="lede mt-3">{c.price}: <strong className="text-ink">{formatBdt(locale, price)}</strong></p>
              <div className="mt-8 grid gap-3 md:grid-cols-2">
                {cohorts.length > 0 && (
                  <div className="bg-bg p-5 md:p-8">
                    <h3 className="text-2xl">{c.cohort}</h3>
                    <ul className="mt-5">
                      {cohorts.map((cohort) => (
                        <li key={cohort.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
                          <span>
                            <span className="block font-medium">{tr(locale, cohort.nameEn, cohort.nameBn)}</span>
                            <span className="meta">{formatDate(locale, cohort.startsOn)}</span>
                          </span>
                          <a href={`/${locale}/checkout?type=CHALLENGE&id=${cohort.id}`} className="btn btn-primary btn-sm" data-cta="thirty_day_cohort">{c.primary}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="bg-bg p-5 md:p-8">
                  <h3 className="text-2xl">{c.selfPaced}</h3>
                  <p className="mt-3 max-w-[48ch] text-muted">{c.selfBody}</p>
                  <a href={`/${locale}/checkout?type=CHALLENGE&id=self`} className={`btn ${cohorts.length ? "btn-secondary" : "btn-primary"} mt-6`} data-cta="thirty_day_self">{c.primary}</a>
                </div>
              </div>
            </>
          ) : (
            <p className="lede mt-3">{c.priceSoon}</p>
          )}
        </div>
      </section>

      <SplitSection title={c.faqTitle}>
        <FaqList items={c.faq} />
      </SplitSection>

      <EndCta locale={locale} settings={settings} heading={c.endTitle} body={c.endBody} primary={previewCta} />
    </>
  );
}
