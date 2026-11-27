import type { Metadata } from "next";
import Link from "next/link";
import { CtaPair, MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { LessonBody } from "@/components/lesson-body";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

const COPY = {
  en: {
    title: "Day 1 free: 30-Day HR Certification",
    desc: "Try the first chip of the MYHRCRAFT 30-Day HR Certification for free, with no account needed.",
    back: "30-Day HR Certification",
    eyebrow: "Free preview",
    task: "Today's task",
    taskNote: "In the full program you submit this task to complete the chip, earn points and build your streak.",
    primary: "Start my 30 days",
    secondary: "See the full plan",
    missing: "Day 1 is being prepared.",
  },
  bn: {
    title: "প্রথম দিন ফ্রি: ৩০ দিনের HR সার্টিফিকেশন",
    desc: "MYHRCRAFT ৩০ দিনের HR সার্টিফিকেশনের প্রথম চিপ ফ্রিতে দেখুন, অ্যাকাউন্ট লাগবে না।",
    back: "৩০ দিনের HR সার্টিফিকেশন",
    eyebrow: "ফ্রি প্রিভিউ",
    task: "আজকের কাজ",
    taskNote: "পূর্ণ প্রোগ্রামে এই কাজ জমা দিলে চিপ সম্পন্ন হয়, পয়েন্ট পাবেন এবং ধারা তৈরি হবে।",
    primary: "৩০ দিন শুরু করুন",
    secondary: "পুরো পরিকল্পনা দেখুন",
    missing: "প্রথম দিনের বিষয়বস্তু প্রস্তুত করা হচ্ছে।",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/30-day-certification/day-1", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function DayOnePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, day] = await Promise.all([getSettings(), db.challengeDay.findUnique({ where: { day: 1 } })]);
  const primary = { href: "/30-day-certification#start", label: c.primary, id: "day1_start" };
  return (
    <div className="wrap section">
      <Link href={`/${locale}/30-day-certification`} className="text-sm text-muted hover:text-accent">{c.back}</Link>
      {day ? (
        <>
          <p className="tag tag-accent mt-4">{c.eyebrow}</p>
          <h1 className="mt-3 text-4xl md:text-5xl">{tr(locale, day.titleEn, day.titleBn)}</h1>
          <div className="mt-6">
            <LessonBody locale={locale} videoUrl={day.videoUrl} body={tr(locale, day.contentEn, day.contentBn)} title={tr(locale, day.titleEn, day.titleBn)} />
          </div>
          <div className="tile mt-8 h-auto max-w-[68ch]">
            <h2 className="text-2xl">{c.task}</h2>
            <p className="mt-2">{tr(locale, day.taskEn, day.taskBn)}</p>
            <p className="mt-3 text-sm text-muted">{c.taskNote}</p>
          </div>
          <div className="mt-8">
            <CtaPair locale={locale} primary={primary} secondary={{ href: "/30-day-certification", label: c.secondary, id: "day1_plan" }} />
          </div>
        </>
      ) : (
        <p className="lede mt-6">{c.missing}</p>
      )}
      <MobileCtaBar locale={locale} settings={settings} primary={primary} />
    </div>
  );
}
