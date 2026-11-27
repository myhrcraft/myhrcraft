import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MobileCtaBar } from "@/components/page-cta";
import { QuestionCard } from "@/components/question-card";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { resolveLocale, tr } from "@/lib/i18n";
import { TOPICS, type QuestionOption } from "@/lib/queries";
import { JsonLd, pageMeta, siteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

type Params = Promise<{ locale: string; slug: string }>;

const COPY = {
  en: { back: "Practice Arena", more: "Solve today's question", certify: "Get certified", reason: "Why this matters on the job", desc: "An HR practice question with a worked explanation." },
  bn: { back: "প্র্যাকটিস অ্যারেনা", more: "আজকের প্রশ্ন সমাধান করুন", certify: "সনদ অর্জন করুন", reason: "কাজের ক্ষেত্রে এর গুরুত্ব", desc: "ব্যাখ্যাসহ একটি HR অনুশীলন প্রশ্ন।" },
};

async function load(slug: string) {
  return db.question.findFirst({ where: { slug, status: "PUBLISHED", pool: { in: ["PRACTICE", "BOTH"] } } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const question = await load(slug);
  if (!question) return {};
  const stem = tr(locale, question.stemEn, question.stemBn);
  // Only questions marked as public pages may rank. The explanation is deliberately on those pages.
  return pageMeta({ locale, path: `/practice/${slug}`, title: stem.slice(0, 58), description: `${COPY[locale].desc} ${stem}`, noindex: !question.isPublicPage });
}

export default async function QuestionPage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const question = await load(slug);
  if (!question) notFound();
  const c = COPY[locale];
  const dict = getDict(locale);
  const settings = await getSettings();
  const options = (question.options as unknown as QuestionOption[]).map((option) => option[locale] || option.en);
  const stem = tr(locale, question.stemEn, question.stemBn);
  const explanation = tr(locale, question.explanationEn, question.explanationBn);
  return (
    <div className="wrap section narrow">
      {question.isPublicPage && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "QAPage",
            mainEntity: {
              "@type": "Question",
              name: stem,
              answerCount: 1,
              acceptedAnswer: { "@type": "Answer", text: `${options[question.correctIndex]}. ${explanation}`, url: `${siteUrl()}/${locale}/practice/${slug}` },
            },
          }}
        />
      )}
      <Link href={`/${locale}/practice`} className="text-sm text-muted hover:text-accent">{c.back}</Link>
      <div className="mb-4 mt-3 flex flex-wrap gap-2">
        <span className="tag">{TOPICS[question.topic]?.[locale] ?? question.topic}</span>
        <span className="tag">{dict.difficulty[question.difficulty]}</span>
      </div>
      <QuestionCard locale={locale} slug={slug} stem={stem} options={options} heading="h1" />
      <p className="mt-8">
        <Link href={`/${locale}/certification-exam`} className="link" data-cta="question_get_certified">{c.certify}</Link>
      </p>
      <MobileCtaBar locale={locale} settings={settings} primary={{ href: "/practice#today", label: c.more, id: "question_today" }} />
    </div>
  );
}
