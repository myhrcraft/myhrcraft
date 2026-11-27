import { PHOTOS } from "@/lib/photos";
import { BookOpen, CheckCircle, ClipboardText, Exam, PlayCircle, VideoCamera } from "@phosphor-icons/react/dist/ssr";
import { FaqList, PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaPair, MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { formatBdt, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { breadcrumbLd, faqLd, JsonLd, pageMeta, siteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

type Params = Promise<{ locale: string; slug: string }>;
type Faq = { qEn: string; aEn: string; qBn: string; aBn: string };

const COPY = {
  en: { outcomes: "What you will be able to do", syllabus: "Syllabus", enroll: "Enroll now", preview: "Watch a free lesson", previewTag: "Free preview", trainer: "Your trainer", reviews: "What learners say", home: "Home", courses: "Courses" },
  bn: { outcomes: "আপনি যা করতে পারবেন", syllabus: "সিলেবাস", enroll: "এখনই ভর্তি হোন", preview: "একটি ফ্রি লেসন দেখুন", previewTag: "ফ্রি প্রিভিউ", trainer: "আপনার প্রশিক্ষক", reviews: "শিক্ষার্থীরা যা বলেন", home: "হোম", courses: "কোর্স" },
};

const LESSON_ICON = { VIDEO: PlayCircle, READING: BookOpen, QUIZ: Exam, ASSIGNMENT: ClipboardText, LIVE: VideoCamera };

async function load(slug: string) {
  return db.course.findFirst({
    where: { slug, published: true },
    include: {
      trainer: { select: { name: true, handle: true, titleEn: true, titleBn: true, bioEn: true, bioBn: true } },
      modules: { orderBy: { sort: "asc" }, include: { lessons: { orderBy: { sort: "asc" } } } },
      reviews: { where: { published: true }, include: { user: { select: { name: true } } }, take: 6 },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const course = await load(slug);
  if (!course) return {};
  return pageMeta({ locale, path: `/courses/${slug}`, title: tr(locale, course.titleEn, course.titleBn), description: tr(locale, course.summaryEn, course.summaryBn), image: course.coverUrl });
}

export default async function CoursePage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const course = await load(slug);
  if (!course) notFound();
  const c = COPY[locale];
  const dict = getDict(locale);
  const settings = await getSettings();
  const title = tr(locale, course.titleEn, course.titleBn);
  const summary = tr(locale, course.summaryEn, course.summaryBn);
  const outcomes = locale === "bn" && course.outcomesBn.length ? course.outcomesBn : course.outcomesEn;
  const lessons = course.modules.flatMap((module) => module.lessons);
  const preview = lessons.find((lesson) => lesson.isPreview);
  const faq = ((course.faq as Faq[] | null) ?? []).map((item) => ({ q: tr(locale, item.qEn, item.qBn), a: tr(locale, item.aEn, item.aBn) }));
  const checkout = `/checkout?type=COURSE&id=${course.id}`;
  const primary = { href: checkout, label: `${c.enroll}: ${formatBdt(locale, course.priceBdt)}`, id: `course_${course.slug}_enroll` };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(locale, [{ name: c.home, path: "" }, { name: c.courses, path: "/courses" }, { name: title, path: `/courses/${slug}` }]),
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: title,
            description: summary,
            inLanguage: ["en", "bn"],
            provider: { "@type": "Organization", name: "MYHRCRAFT", url: siteUrl() },
            offers: { "@type": "Offer", category: "Paid", price: course.priceBdt, priceCurrency: "BDT", url: `${siteUrl()}/${locale}/courses/${slug}` },
            hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${course.hours}H` },
          },
          ...(faq.length ? [faqLd(faq)] : []),
        ]}
      />
      <PageHero
        photo={PHOTOS.classroom}
        crumbs={[{ label: c.home, href: `/${locale}` }, { label: c.courses, href: `/${locale}/courses` }, { label: title }]}
        title={title}
        sub={summary}
        actions={
          <p className="meta">
            {course.trainer?.name && <>{dict.common.trainer}: {course.trainer.name}. </>}
            {formatNumber(locale, lessons.length)} {dict.common.lessons}
            {course.hours > 0 && <>, {formatNumber(locale, course.hours)} {dict.common.hours}</>}. {dict.common.level}: {course.level}
          </p>
        }
        aside={
          <div className="lg:flex lg:h-full lg:flex-col lg:items-end lg:justify-end">
            <p className="text-5xl">{formatBdt(locale, course.priceBdt)}</p>
            <div className="btn-set mt-6">
              <Link href={`/${locale}${checkout}`} data-cta={primary.id} className="btn btn-primary">{c.enroll}</Link>
              {preview && (
                <Link href={`/${locale}/courses/${slug}/preview`} data-cta={`course_${course.slug}_preview`} className="btn btn-secondary">{c.preview}</Link>
              )}
            </div>
          </div>
        }
      />

      <div className="wrap section grid gap-x-8 gap-y-12 lg:grid-cols-16">
        <div className="min-w-0 lg:col-span-11">
          {outcomes.length > 0 && (
            <>
              <h2 className="text-2xl md:text-3xl">{c.outcomes}</h2>
              <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">
                {outcomes.map((outcome) => (
                  <li key={outcome} className="flex gap-3 border-t border-line py-3">
                    <CheckCircle size={20} className="mt-0.5 flex-none text-accent" aria-hidden />
                    {outcome}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="prose-hr mt-10" dangerouslySetInnerHTML={{ __html: renderMarkdown(tr(locale, course.descriptionEn, course.descriptionBn)) }} />

          <h2 className="mt-14 text-2xl md:text-3xl">{c.syllabus}</h2>
          <div className="mt-5">
            {course.modules.map((module) => (
              <details key={module.id} className="acc" open>
                <summary className="font-semibold">{tr(locale, module.titleEn, module.titleBn)}</summary>
                <ul className="px-4 pb-3">
                  {module.lessons.map((lesson) => {
                    const Icon = LESSON_ICON[lesson.kind];
                    return (
                      <li key={lesson.id} className="flex items-center gap-3 py-2 text-[0.9375rem]">
                        <Icon size={18} className="flex-none text-muted" aria-hidden />
                        <span className="flex-1">{tr(locale, lesson.titleEn, lesson.titleBn)}</span>
                        {lesson.isPreview && <span className="tag tag-accent">{c.previewTag}</span>}
                        <span className="meta">{formatNumber(locale, lesson.minutes)} {dict.common.minutes}</span>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>

          {faq.length > 0 && (
            <>
              <h2 className="mt-14 text-2xl md:text-3xl">{dict.common.faq}</h2>
              <div className="mt-5"><FaqList items={faq} /></div>
            </>
          )}

          {course.reviews.length > 0 && (
            <>
              <h2 className="mt-14 text-2xl md:text-3xl">{c.reviews}</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {course.reviews.map((review) => (
                  <li key={review.id} className="tile">
                    <p className="text-sm font-semibold" aria-label={`${review.rating} / 5`}>{"★".repeat(review.rating)}<span className="text-line">{"★".repeat(5 - review.rating)}</span></p>
                    <p className="mt-1">{review.body}</p>
                    <p className="mt-2 text-sm text-muted">{review.user.name}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="space-y-px lg:col-span-5">
          {course.trainer && (
            <div className="tile h-auto">
              <h2 className="text-sm text-muted">{c.trainer}</h2>
              <p className="mt-3 text-xl">{course.trainer.name}</p>
              <p className="text-sm text-muted">{tr(locale, course.trainer.titleEn, course.trainer.titleBn)}</p>
              <p className="mt-2 text-sm">{tr(locale, course.trainer.bioEn, course.trainer.bioBn)}</p>
              {course.trainer.handle && (
                <Link className="link mt-2 inline-block text-sm" href={`/${locale}/authors/${course.trainer.handle}`}>
                  {locale === "bn" ? `${course.trainer.name}-এর প্রোফাইল দেখুন` : `View the profile of ${course.trainer.name}`}
                </Link>
              )}
            </div>
          )}
          <div className="tile h-auto lg:sticky lg:top-16">
            <p className="text-3xl">{formatBdt(locale, course.priceBdt)}</p>
            <div className="mt-4">
              <CtaPair locale={locale} primary={{ ...primary, label: c.enroll, id: `${primary.id}_side` }} />
            </div>
          </div>
        </aside>
      </div>
      <MobileCtaBar locale={locale} settings={settings} primary={primary} />
    </>
  );
}
