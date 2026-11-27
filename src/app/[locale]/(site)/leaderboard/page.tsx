import { PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { EndCta } from "@/components/page-cta";
import { formatNumber, resolveLocale } from "@/lib/i18n";
import { leaderboard, type LeaderboardPeriod } from "@/lib/points";
import { TOPICS } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    title: "HR leaderboard: top learners",
    desc: "See the top HR learners on MYHRCRAFT this week, this month and of all time, across every topic.",
    h1: "Leaderboard",
    sub: "Points from the Practice Arena, the 30-Day Certification and exams. Names appear only for learners who opt in.",
    periods: { week: "This week", month: "This month", all: "All time" } as Record<LeaderboardPeriod, string>,
    allTopics: "All topics",
    rank: "Rank",
    learner: "Learner",
    points: "Points",
    empty: "No points on the board yet for this view. Solve a question to be the first.",
    primary: "Start practising",
    secondary: "Get certified",
    endTitle: "Put your name on the board",
    endBody: "Every question you solve counts towards this week's ranking.",
  },
  bn: {
    title: "HR লিডারবোর্ড: শীর্ষ শিক্ষার্থী",
    desc: "MYHRCRAFT-এ এই সপ্তাহের, এই মাসের ও সর্বকালের শীর্ষ HR শিক্ষার্থীদের দেখুন, প্রতিটি বিষয়ে।",
    h1: "লিডারবোর্ড",
    sub: "প্র্যাকটিস অ্যারেনা, ৩০ দিনের সার্টিফিকেশন ও পরীক্ষার পয়েন্ট। সম্মতি দিলেই শুধু নাম দেখানো হয়।",
    periods: { week: "এই সপ্তাহ", month: "এই মাস", all: "সর্বকাল" } as Record<LeaderboardPeriod, string>,
    allTopics: "সব বিষয়",
    rank: "র‍্যাংক",
    learner: "শিক্ষার্থী",
    points: "পয়েন্ট",
    empty: "এই তালিকায় এখনো কোনো পয়েন্ট নেই। একটি প্রশ্ন সমাধান করে প্রথম হোন।",
    primary: "অনুশীলন শুরু করুন",
    secondary: "সনদ অর্জন করুন",
    endTitle: "লিডারবোর্ডে আপনার নাম তুলুন",
    endBody: "আপনার সমাধান করা প্রতিটি প্রশ্ন এই সপ্তাহের র‍্যাংকিংয়ে যোগ হয়।",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/leaderboard", title: COPY[locale].title, description: COPY[locale].desc });
}

const PERIODS: LeaderboardPeriod[] = ["week", "month", "all"];

export default async function LeaderboardPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ period?: string; topic?: string }>;
}) {
  const locale = await resolveLocale(params);
  const query = await searchParams;
  const c = COPY[locale];
  const period = PERIODS.find((value) => value === query.period) ?? "week";
  const topic = query.topic && TOPICS[query.topic] ? query.topic : undefined;
  const [settings, rows] = await Promise.all([getSettings(), leaderboard({ period, topic })]);

  const url = (next: { period: LeaderboardPeriod; topic?: string }) => {
    const params = new URLSearchParams({ period: next.period });
    if (next.topic) params.set("topic", next.topic);
    return `/${locale}/leaderboard?${params}`;
  };
  const pill = (active: boolean) => `chip ${active ? "chip-on" : ""}`;

  return (
    <>
      <PageHero title={c.h1} sub={c.sub} />
      <section className="wrap section">
        <div className="space-y-2">
          <ul className="flex flex-wrap gap-2">
            {PERIODS.map((value) => (
              <li key={value}><Link href={url({ period: value, topic })} className={pill(period === value)} aria-current={period === value ? "true" : undefined}>{c.periods[value]}</Link></li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-2">
            <li><Link href={url({ period })} className={pill(!topic)}>{c.allTopics}</Link></li>
            {Object.entries(TOPICS).map(([key, value]) => (
              <li key={key}><Link href={url({ period, topic: key })} className={pill(topic === key)}>{value[locale]}</Link></li>
            ))}
          </ul>
        </div>
        {rows.length === 0 ? (
          <p className="tile mt-8 h-auto text-muted">{c.empty}</p>
        ) : (
          <div className="mt-8">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th scope="col">{c.rank}</th><th scope="col">{c.learner}</th><th scope="col" className="text-end">{c.points}</th></tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.userId}>
                      <td className="w-16 font-mono">{formatNumber(locale, row.rank)}</td>
                      <td>
                        {row.handle ? <Link className="link" href={`/${locale}/u/${row.handle}`}>{row.name}</Link> : <span className={row.visible ? "font-medium" : "text-muted"}>{row.visible ? row.name : `${c.learner} ${row.name}`}</span>}
                      </td>
                      <td className="text-end font-mono">{formatNumber(locale, row.points)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
      <EndCta
        locale={locale}
        settings={settings}
        heading={c.endTitle}
        body={c.endBody}
        primary={{ href: "/practice", label: c.primary, id: "leaderboard_practice" }}
        secondary={{ href: "/certification-exam", label: c.secondary, id: "leaderboard_certify" }}
      />
    </>
  );
}
