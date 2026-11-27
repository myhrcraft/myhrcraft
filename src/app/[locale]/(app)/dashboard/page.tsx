import { ArrowRight, Flame, Medal, Star, Trophy } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { BADGES, userStreak, type BadgeKey } from "@/lib/points";
import { requireUser } from "@/lib/session";
import { currentDay } from "@/lib/challenge-logic";

const COPY = {
  en: {
    hi: "Hello",
    points: "Total points",
    streak: "Day streak",
    badges: "Badges",
    continue: "Continue learning",
    noCourses: "You have no courses yet.",
    browse: "Explore courses",
    day: "Day",
    challenge: "30-Day HR Certification",
    openToday: "Open today's chip",
    today: "Today's question",
    solve: "Solve today's question",
    board: "See the leaderboard",
    tickets: "Your classroom batches",
    ticket: "Open ticket",
    start30: "Start my 30 days",
    start30Body: "One chip a day, a certificate on day 30. Day 1 is free to try.",
    noBadges: "Solve your first question to earn a badge.",
    progress: "complete",
  },
  bn: {
    hi: "স্বাগতম",
    points: "মোট পয়েন্ট",
    streak: "দিনের ধারা",
    badges: "ব্যাজ",
    continue: "শেখা চালিয়ে যান",
    noCourses: "আপনার এখনো কোনো কোর্স নেই।",
    browse: "কোর্সগুলো দেখুন",
    day: "দিন",
    challenge: "৩০ দিনের HR সার্টিফিকেশন",
    openToday: "আজকের চিপ খুলুন",
    today: "আজকের প্রশ্ন",
    solve: "আজকের প্রশ্ন সমাধান করুন",
    board: "লিডারবোর্ড দেখুন",
    tickets: "আপনার ক্লাসরুম ব্যাচ",
    ticket: "টিকিট খুলুন",
    start30: "৩০ দিন শুরু করুন",
    start30Body: "দিনে একটি চিপ, ৩০তম দিনে সনদ। প্রথম দিন ফ্রি দেখা যায়।",
    noBadges: "প্রথম প্রশ্নটি সমাধান করে একটি ব্যাজ জিতুন।",
    progress: "সম্পন্ন",
  },
};

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard`);
  const c = COPY[locale];
  const [total, streak, badges, enrollments, challenge, registrations] = await Promise.all([
    db.pointEvent.aggregate({ where: { userId: user.id }, _sum: { points: true } }),
    userStreak(user.id),
    db.userBadge.findMany({ where: { userId: user.id }, orderBy: { awardedAt: "asc" } }),
    db.enrollment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { course: { include: { modules: { select: { lessons: { select: { id: true, progress: { where: { userId: user.id }, select: { id: true } } } } } } } } },
    }),
    db.challengeEnrollment.findUnique({ where: { userId: user.id } }),
    db.registration.findMany({ where: { userId: user.id, status: "CONFIRMED", batch: { endsAt: { gte: new Date() } } }, include: { batch: true } }),
  ]);

  const stats = [
    { label: c.points, value: formatNumber(locale, total._sum.points ?? 0), icon: Star },
    { label: c.streak, value: formatNumber(locale, streak), icon: Flame },
    { label: c.badges, value: formatNumber(locale, badges.length), icon: Medal },
  ];

  return (
    <div className="max-w-5xl">
      <h1 className="section-title">{c.hi}, {user.name}</h1>
      <dl className="mt-6 grid grid-cols-3 gap-3 md:max-w-xl">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="tile h-auto p-4">
            <Icon size={20} className="text-accent" aria-hidden />
            <dd className="mt-3 text-3xl">{value}</dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      {challenge ? (
        <Link href={`/${locale}/dashboard/challenge`} className="theme-dark mt-6 flex flex-wrap items-center justify-between gap-3 p-5 rounded-[var(--radius-card)] hover:bg-[#1d3529]">
          <span>
            <span className="block font-semibold">{c.challenge}</span>
            <span className="meta">{c.day} {formatNumber(locale, Math.max(1, currentDay(challenge.startsOn, new Date())))}</span>
          </span>
          <span className="inline-flex items-center gap-2 text-accent">{c.openToday} <ArrowRight size={18} aria-hidden /></span>
        </Link>
      ) : (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="font-semibold">{c.challenge}</p>
            <p className="text-sm text-muted">{c.start30Body}</p>
          </div>
          <Link href={`/${locale}/30-day-certification`} className="btn btn-primary btn-sm" data-cta="dashboard_start_30">{c.start30}</Link>
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-xl">{c.continue}</h2>
        {enrollments.length === 0 ? (
          <p className="mt-2 text-muted">{c.noCourses} <Link href={`/${locale}/courses`} className="link">{c.browse}</Link></p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {enrollments.map(({ course }) => {
              const lessons = course.modules.flatMap((m) => m.lessons);
              const done = lessons.filter((lesson) => lesson.progress.length > 0).length;
              const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
              return (
                <li key={course.id}>
                  <Link href={`/${locale}/learn/${course.slug}`} className="tile h-auto p-4">
                    <span className="text-lg">{tr(locale, course.titleEn, course.titleBn)}</span>
                    <progress className="mt-3 block h-2 w-full accent-[var(--accent)]" max={100} value={percent} aria-label={`${percent}%`} />
                    <span className="mt-1 block text-sm text-muted">{formatNumber(locale, percent)}% {c.progress}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {registrations.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl">{c.tickets}</h2>
          <ul className="mt-3 space-y-2">
            {registrations.map((registration) => (
              <li key={registration.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <span className="font-medium">{tr(locale, registration.batch.titleEn, registration.batch.titleBn)}</span>
                <Link href={`/${locale}/ticket/${registration.ticketToken}`} className="link text-sm">{c.ticket}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-xl">{c.badges}</h2>
        {badges.length === 0 ? (
          <p className="mt-2 text-muted">{c.noBadges}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {badges.map((badge) => (
              <li key={badge.id} className="tag tag-accent min-h-9 px-3"><Medal size={16} aria-hidden /> {BADGES[badge.badge as BadgeKey]?.[locale] ?? badge.badge}</li>
            ))}
          </ul>
        )}
      </section>

      <div className="btn-set mt-8">
        <Link href={`/${locale}/practice`} className="btn btn-primary" data-cta="dashboard_practice">{c.solve}</Link>
        <Link href={`/${locale}/leaderboard`} className="btn btn-secondary"><Trophy size={18} aria-hidden /> {c.board}</Link>
      </div>
    </div>
  );
}
