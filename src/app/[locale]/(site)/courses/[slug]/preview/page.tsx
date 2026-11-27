import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonBody } from "@/components/lesson-body";
import { CtaPair, MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { formatBdt, resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

type Params = Promise<{ locale: string; slug: string }>;

async function load(slug: string) {
  return db.course.findFirst({
    where: { slug, published: true },
    include: { modules: { orderBy: { sort: "asc" }, include: { lessons: { where: { isPreview: true }, orderBy: { sort: "asc" }, take: 1 } } } },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const course = await load(slug);
  if (!course) return {};
  return pageMeta({
    locale,
    path: `/courses/${slug}/preview`,
    title: `${locale === "bn" ? "ফ্রি লেসন" : "Free lesson"}: ${tr(locale, course.titleEn, course.titleBn)}`.slice(0, 60),
    description: tr(locale, course.summaryEn, course.summaryBn),
  });
}

export default async function PreviewPage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const course = await load(slug);
  const lesson = course?.modules.flatMap((module) => module.lessons)[0];
  if (!course || !lesson) notFound();
  const settings = await getSettings();
  const enroll = locale === "bn" ? "এখনই ভর্তি হোন" : "Enroll now";
  const primary = {
    href: `/checkout?type=COURSE&id=${course.id}`,
    label: `${enroll}: ${formatBdt(locale, course.priceBdt)}`,
    id: `course_${slug}_preview_enroll`,
  };
  return (
    <div className="wrap section">
      <Link href={`/${locale}/courses/${slug}`} className="text-sm text-muted hover:text-accent">{tr(locale, course.titleEn, course.titleBn)}</Link>
      <h1 className="mt-2 text-3xl md:text-4xl">{tr(locale, lesson.titleEn, lesson.titleBn)}</h1>
      <div className="mt-6"><LessonBody locale={locale} videoUrl={lesson.videoUrl} body={tr(locale, lesson.bodyEn, lesson.bodyBn)} title={tr(locale, lesson.titleEn, lesson.titleBn)} /></div>
      <div className="mt-8"><CtaPair locale={locale} primary={primary} /></div>
      <MobileCtaBar locale={locale} settings={settings} primary={primary} />
    </div>
  );
}
