import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import { Trophy } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { EndCta } from "@/components/page-cta";
import { QuestionCard } from "@/components/question-card";
import { getDict } from "@/lib/dict";
import { formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { practiceQuestions, todaysQuestion, TOPICS, type QuestionOption } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    title: "HR Practice Arena: free HR case questions",
    desc: "Free HR interview and case questions on labour law, payroll and recruitment. Earn points, keep your streak and climb the leaderboard.",
    h1: "Practice Arena",
    sub: "Real HR cases, sorted by topic and difficulty. Earn points for every question you get right.",
    today: "Today's question",
    leaderboard: "See the leaderboard",
    all: "All",
    browse: "Browse questions",
    none: "No questions match this filter.",
    points: { EASY: 5, MEDIUM: 10, HARD: 20 },
    pts: "pts",
    empty: "Questions are being added. Please check back soon.",
    endTitle: "Turn practice into a certificate",
    endBody: "When you are ready, sit the MYHRCRAFT certification exam.",
    endCta: "Get certified",
    primarySticky: "Solve today's question",
  },
  bn: {
    title: "HR প্র্যাকটিস অ্যারেনা: ফ্রি HR কেস প্রশ্ন",
    desc: "শ্রম আইন, পে-রোল ও নিয়োগ নিয়ে ফ্রি HR ইন্টারভিউ ও কেস প্রশ্ন। পয়েন্ট জিতুন, ধারা বজায় রাখুন, লিডারবোর্ডে উঠুন।",
    h1: "প্র্যাকটিস অ্যারেনা",
    sub: "বিষয় ও কাঠিন্য অনুযায়ী সাজানো বাস্তব HR কেস। প্রতিটি সঠিক উত্তরে পয়েন্ট পাবেন।",
    today: "আজকের প্রশ্ন",
    leaderboard: "লিডারবোর্ড দেখুন",
    all: "সব",
    browse: "প্রশ্নগুলো দেখুন",
    none: "এই ফিল্টারে কোনো প্রশ্ন নেই।",
    points: { EASY: 5, MEDIUM: 10, HARD: 20 },
    pts: "পয়েন্ট",
    empty: "প্রশ্ন যোগ করা হচ্ছে। শিগগিরই আবার দেখুন।",
    endTitle: "অনুশীলনকে সনদে রূপ দিন",
    endBody: "প্রস্তুত হলে MYHRCRAFT সার্টিফিকেশন পরীক্ষা দিন।",
    endCta: "সনদ অর্জন করুন",
    primarySticky: "আজকের প্রশ্ন সমাধান করুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/practice", title: COPY[locale].title, description: COPY[locale].desc });
}

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;

export default async function PracticePage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ topic?: string; level?: string }>;
}) {
  const locale = await resolveLocale(params);
  const { topic, level } = await searchParams;
  const c = COPY[locale];
  const dict = getDict(locale);
  const difficulty = DIFFICULTIES.find((value) => value === level);
  const activeTopic = topic && TOPICS[topic] ? topic : undefined;
  const [settings, today, questions] = await Promise.all([
    getSettings(),
    todaysQuestion(),
    practiceQuestions({ topic: activeTopic, difficulty }),
  ]);

  const url = (next: { topic?: string; level?: string }) => {
    const query = new URLSearchParams();
    if (next.topic) query.set("topic", next.topic);
    if (next.level) query.set("level", next.level);
    const text = query.toString();
    return `/${locale}/practice${text ? `?${text}` : ""}`;
  };
  const pill = (active: boolean) => `chip ${active ? "chip-on" : ""}`;

  return (
    <>
      <PageHero
        photo={PHOTOS.desk}
        title={c.h1}
        sub={c.sub}
        actions={
          <Link href={`/${locale}/leaderboard`} className="link inline-flex items-center gap-2" data-cta="practice_leaderboard">
            <Trophy size={18} aria-hidden /> {c.leaderboard}
          </Link>
        }
        aside={
        <div id="today" className="bg-bg p-5 md:p-8">
          <p className="mb-3 text-sm text-accent">{c.today}</p>
          {today ? (
            <QuestionCard
              locale={locale}
              slug={today.slug}
              stem={tr(locale, today.stemEn, today.stemBn)}
              options={(today.options as unknown as QuestionOption[]).map((option) => option[locale] || option.en)}
              heading="h2"
            />
          ) : (
            <p className="text-muted">{c.empty}</p>
          )}
        </div>
        }
      />

      <section className="wrap section">
        <h2 className="section-title">{c.browse}</h2>
        <nav aria-label={c.browse} className="mt-6 space-y-2">
          <ul className="flex flex-wrap gap-2">
            <li><Link href={url({ level })} className={pill(!activeTopic)}>{c.all}</Link></li>
            {Object.entries(TOPICS).map(([key, value]) => (
              <li key={key}><Link href={url({ topic: key, level })} className={pill(activeTopic === key)}>{value[locale]}</Link></li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-2">
            <li><Link href={url({ topic: activeTopic })} className={pill(!difficulty)}>{c.all}</Link></li>
            {DIFFICULTIES.map((value) => (
              <li key={value}><Link href={url({ topic: activeTopic, level: value })} className={pill(difficulty === value)}>{dict.difficulty[value]}</Link></li>
            ))}
          </ul>
        </nav>
        {questions.length === 0 ? (
          <p className="mt-6 text-muted">{c.none}</p>
        ) : (
          <ul className="mt-8 border-b border-line">
            {questions.map((question) => (
              <li key={question.slug}>
                <Link href={`/${locale}/practice/${question.slug}`} className="row-link group">
                  <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 py-4 md:px-4">
                  <span className="min-w-0 flex-1 basis-80 group-hover:text-accent">{tr(locale, question.stemEn, question.stemBn)}</span>
                  <span className="flex items-center gap-2 text-sm text-muted">
                    <span className="tag">{TOPICS[question.topic]?.[locale] ?? question.topic}</span>
                    <span className="tag">{dict.difficulty[question.difficulty]}</span>
                    <span className="meta">{formatNumber(locale, c.points[question.difficulty])} {c.pts}</span>
                  </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <EndCta locale={locale} settings={settings} heading={c.endTitle} body={c.endBody} primary={{ href: "/certification-exam", label: c.endCta, id: "practice_get_certified" }} />
    </>
  );
}
