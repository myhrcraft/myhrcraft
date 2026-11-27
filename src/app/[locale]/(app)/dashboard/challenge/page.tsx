import { ChatsCircle, Flame, SealCheck, Star, UsersThree, VideoCamera } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ChipBoard } from "@/components/chip-board";
import { chipState, currentDay, streakLength, type ChipRecord, type ChipState } from "@/lib/challenge-logic";
import { isPdfSafeName } from "@/lib/certificates";
import { db } from "@/lib/db";
import { formatDate, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { leaderboard } from "@/lib/points";
import { requireUser } from "@/lib/session";

const COPY = {
  en: {
    title: "Your 30 days",
    notEnrolled: "You have not started the 30-Day HR Certification yet.",
    start: "Start my 30 days",
    tryFree: "Try Day 1 free",
    startsOn: "Your first chip opens on",
    day: "Day",
    of: "of 30",
    done: "chips done",
    streak: "day streak",
    points: "points",
    open: "Open today's chip",
    missedNote: "You have missed chips. You can still submit them to finish the program, but they no longer count towards your streak.",
    live: "Weekly live Q&A",
    group: "Community group",
    cohortBoard: "Your batch leaderboard",
    certificate: "Your certificate is ready",
    viewCert: "See my certificates",
    nameNeeded: "Add your name in English letters to your profile, so we can print it on your certificate.",
    profile: "Go to my profile",
    legend: { done: "Done", open: "Open", missed: "Missed", locked: "Locked" },
  },
  bn: {
    title: "আপনার ৩০ দিন",
    notEnrolled: "আপনি এখনো ৩০ দিনের HR সার্টিফিকেশন শুরু করেননি।",
    start: "৩০ দিন শুরু করুন",
    tryFree: "প্রথম দিন ফ্রি দেখুন",
    startsOn: "আপনার প্রথম চিপ খুলবে",
    day: "দিন",
    of: "/ ৩০",
    done: "চিপ সম্পন্ন",
    streak: "দিনের ধারা",
    points: "পয়েন্ট",
    open: "আজকের চিপ খুলুন",
    missedNote: "কিছু চিপ বাদ পড়েছে। প্রোগ্রাম শেষ করতে এগুলো এখনো জমা দিতে পারবেন, তবে ধারায় গণনা হবে না।",
    live: "সাপ্তাহিক লাইভ প্রশ্নোত্তর",
    group: "কমিউনিটি গ্রুপ",
    cohortBoard: "আপনার ব্যাচের লিডারবোর্ড",
    certificate: "আপনার সনদ প্রস্তুত",
    viewCert: "আমার সনদগুলো দেখুন",
    nameNeeded: "সনদে ছাপানোর জন্য প্রোফাইলে ইংরেজি অক্ষরে আপনার নাম যোগ করুন।",
    profile: "আমার প্রোফাইলে যান",
    legend: { done: "সম্পন্ন", open: "খোলা", missed: "বাদ পড়েছে", locked: "লক করা" },
  },
};

export default async function ChallengeBoardPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/challenge`);
  const c = COPY[locale];
  const enrollment = await db.challengeEnrollment.findUnique({ where: { userId: user.id }, include: { chips: true, cohort: true } });

  if (!enrollment) {
    return (
      <div className="max-w-2xl">
        <h1 className="section-title">{c.title}</h1>
        <p className="lede mt-3">{c.notEnrolled}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/${locale}/30-day-certification#start`} className="btn btn-primary" data-cta="challenge_start">{c.start}</Link>
          <Link href={`/${locale}/30-day-certification/day-1`} className="btn btn-secondary" data-cta="challenge_day1">{c.tryFree}</Link>
        </div>
      </div>
    );
  }

  const now = new Date();
  const records = new Map<number, ChipRecord>(enrollment.chips.map((chip) => [chip.day, chip]));
  const states = new Map<number, ChipState>();
  for (let day = 1; day <= 30; day++) states.set(day, chipState(day, enrollment.startsOn, now, records));
  const doneCount = [...states.values()].filter((state) => state === "done").length;
  const anyMissed = [...states.values()].includes("missed");
  const day = currentDay(enrollment.startsOn, now);
  const streak = streakLength(enrollment.startsOn, now, records);
  const [points, certificate, cohortRows] = await Promise.all([
    db.pointEvent.aggregate({ where: { userId: user.id, source: { in: ["CHIP", "QUIZ", "STREAK"] } }, _sum: { points: true } }),
    enrollment.finishedAt ? db.certificate.findFirst({ where: { sourceId: enrollment.id } }) : null,
    enrollment.cohortId ? leaderboard({ period: "all", cohortId: enrollment.cohortId, limit: 10 }) : [],
  ]);
  const capstoneAndExamDone = states.get(29) === "done" && states.get(30) === "done";
  const holder = user.certificateName ?? user.name;
  const openDay = [...states.entries()].find(([, state]) => state === "open")?.[0];

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title">{c.title}</h1>
          {enrollment.cohort && <p className="mt-1 text-muted">{tr(locale, enrollment.cohort.nameEn, enrollment.cohort.nameBn)}</p>}
        </div>
        {openDay && <Link href={`/${locale}/dashboard/challenge/${openDay}`} className="btn btn-primary" data-cta="challenge_open_today">{c.open}</Link>}
      </div>

      {day === 0 && <p className="tag tag-accent mt-4">{c.startsOn}: {formatDate(locale, enrollment.startsOn)}</p>}

      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
        <div><dd className="text-3xl font-semibold tabular-nums">{formatNumber(locale, Math.max(day, 0))} <span className="text-base font-normal text-muted">{c.of}</span></dd><dt className="text-sm text-muted">{c.day}</dt></div>
        <div><dd className="text-3xl font-semibold tabular-nums">{formatNumber(locale, doneCount)}</dd><dt className="text-sm text-muted">{c.done}</dt></div>
        <div><dd className="flex items-center gap-1.5 text-3xl font-semibold tabular-nums"><Flame size={24} className="text-accent" aria-hidden /> {formatNumber(locale, streak)}</dd><dt className="text-sm text-muted">{c.streak}</dt></div>
        <div><dd className="flex items-center gap-1.5 text-3xl font-semibold tabular-nums"><Star size={24} className="text-accent" aria-hidden /> {formatNumber(locale, points._sum.points ?? 0)}</dd><dt className="text-sm text-muted">{c.points}</dt></div>
      </dl>

      {certificate && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent bg-accent-soft p-5">
          <p className="flex items-center gap-2 font-semibold"><SealCheck size={24} className="text-accent" aria-hidden /> {c.certificate}</p>
          <Link href={`/${locale}/dashboard/certificates`} className="btn btn-primary btn-sm">{c.viewCert}</Link>
        </div>
      )}
      {!certificate && capstoneAndExamDone && !isPdfSafeName(holder) && (
        <div className="mt-6 bg-warn-soft p-5">
          <p>{c.nameNeeded}</p>
          <Link href={`/${locale}/dashboard/profile`} className="link mt-1 inline-block">{c.profile}</Link>
        </div>
      )}
      {anyMissed && <p className="mt-6 bg-warn-soft p-4 text-[0.9375rem]">{c.missedNote}</p>}

      <div className="mt-8">
        <ChipBoard
          locale={locale}
          states={states}
          hrefFor={(chipDay) => (states.get(chipDay) === "locked" ? null : `/${locale}/dashboard/challenge/${chipDay}`)}
        />
      </div>

      {enrollment.cohort && (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section>
            <h2 className="flex items-center gap-2 text-xl"><UsersThree size={22} aria-hidden /> {c.cohortBoard}</h2>
            <ol className="mt-3 divide-y divide-line border-y border-line">
              {cohortRows.map((row) => (
                <li key={row.userId} className="flex items-center justify-between gap-3 py-2.5">
                  <span>{formatNumber(locale, row.rank)}. {row.userId === user.id ? user.name : row.name}</span>
                  <span className="font-semibold tabular-nums">{formatNumber(locale, row.points)}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="flex flex-wrap content-start gap-3">
            {enrollment.cohort.liveUrl && <a href={enrollment.cohort.liveUrl} target="_blank" rel="noopener" className="btn btn-secondary"><VideoCamera size={18} aria-hidden /> {c.live}</a>}
            {enrollment.cohort.communityUrl && <a href={enrollment.cohort.communityUrl} target="_blank" rel="noopener" className="btn btn-secondary"><ChatsCircle size={18} aria-hidden /> {c.group}</a>}
          </section>
        </div>
      )}
    </div>
  );
}
