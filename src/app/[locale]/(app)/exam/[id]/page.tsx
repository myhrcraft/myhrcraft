import { SealCheck, XCircle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExamRoom } from "@/components/exam-room";
import { finalizeAttempt } from "@/lib/assessment";
import { db } from "@/lib/db";
import { isPastDeadline, type Answers, type PaperItem } from "@/lib/exam-logic";
import { formatNumber, resolveLocale, tr } from "@/lib/i18n";
import type { QuestionOption } from "@/lib/queries";
import { requireUser } from "@/lib/session";

const COPY = {
  en: {
    passed: "You passed",
    failed: "You did not pass this time",
    score: "Your score",
    need: "Pass mark",
    correct: "Correct answers",
    certReady: "Your certificate is ready, and a copy is on its way to your email.",
    certWaitingName: "Add your name in English letters to your profile, so we can issue your certificate.",
    certWaitingCapstone: "Your certificate is issued once both assessors finish grading your capstone.",
    certificates: "See my certificates",
    profile: "Go to my profile",
    practise: "Keep practising",
    dashboard: "Back to my dashboard",
  },
  bn: {
    passed: "আপনি পাশ করেছেন",
    failed: "এবার পাশ করতে পারেননি",
    score: "আপনার নম্বর",
    need: "পাশ নম্বর",
    correct: "সঠিক উত্তর",
    certReady: "আপনার সনদ প্রস্তুত, একটি কপি ইমেইলে পাঠানো হচ্ছে।",
    certWaitingName: "সনদ ইস্যুর জন্য প্রোফাইলে ইংরেজি অক্ষরে আপনার নাম যোগ করুন।",
    certWaitingCapstone: "দুইজন মূল্যায়নকারী ক্যাপস্টোনের নম্বর দেওয়ার পর সনদ ইস্যু হবে।",
    certificates: "আমার সনদগুলো দেখুন",
    profile: "আমার প্রোফাইলে যান",
    practise: "অনুশীলন চালিয়ে যান",
    dashboard: "ড্যাশবোর্ডে ফিরে যান",
  },
};

export default async function ExamPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const user = await requireUser(locale, `/${locale}/exam/${id}`);
  let attempt = await db.examAttempt.findFirst({ where: { id, userId: user.id }, include: { exam: true } });
  if (!attempt) notFound();
  const c = COPY[locale];

  // A closed tab or a dead connection must still end in a result once time is up.
  if (!attempt.submittedAt && isPastDeadline(attempt.deadlineAt, new Date())) {
    attempt = await finalizeAttempt(attempt.id);
  }

  if (attempt.submittedAt) {
    const certificate = attempt.passed
      ? await db.certificate.findFirst({ where: { userId: user.id, title: attempt.exam.certificateTitle, revokedAt: null } })
      : null;
    return (
      <div className="max-w-2xl">
        {attempt.passed ? <SealCheck size={44} className="text-accent" aria-hidden /> : <XCircle size={44} className="text-warn" aria-hidden />}
        <h1 className="mt-3 text-3xl md:text-4xl">{attempt.passed ? c.passed : c.failed}</h1>
        <p className="mt-1 text-muted">{tr(locale, attempt.exam.titleEn, attempt.exam.titleBn)}</p>
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3">
          <div><dd className="text-4xl font-semibold tabular-nums">{formatNumber(locale, attempt.percent ?? 0)}%</dd><dt className="text-sm text-muted">{c.score}</dt></div>
          <div><dd className="text-4xl font-semibold tabular-nums">{formatNumber(locale, attempt.exam.passPercent)}%</dd><dt className="text-sm text-muted">{c.need}</dt></div>
          <div><dd className="text-4xl font-semibold tabular-nums">{formatNumber(locale, attempt.correct ?? 0)}/{formatNumber(locale, attempt.exam.questionCount)}</dd><dt className="text-sm text-muted">{c.correct}</dt></div>
        </dl>
        {attempt.passed && (
          <div className="mt-6 rounded-card bg-accent-soft p-5">
            {certificate ? (
              <>
                <p>{c.certReady}</p>
                <Link href={`/${locale}/dashboard/certificates`} className="btn btn-primary btn-sm mt-3">{c.certificates}</Link>
              </>
            ) : attempt.exam.isChallengeFinal ? (
              <p>{c.certWaitingCapstone}</p>
            ) : (
              <>
                <p>{c.certWaitingName}</p>
                <Link href={`/${locale}/dashboard/profile`} className="link mt-2 inline-block">{c.profile}</Link>
              </>
            )}
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {!attempt.passed && <Link href={`/${locale}/practice`} className="btn btn-primary">{c.practise}</Link>}
          <Link href={`/${locale}/dashboard`} className="btn btn-secondary">{c.dashboard}</Link>
        </div>
      </div>
    );
  }

  const paper = attempt.paper as unknown as PaperItem[];
  const rows = await db.question.findMany({
    where: { id: { in: paper.map((item) => item.q) } },
    // The correct answer and the explanation are never selected here, so they cannot reach the browser.
    select: { id: true, stemEn: true, stemBn: true, options: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const questions = paper.flatMap((item) => {
    const row = byId.get(item.q);
    if (!row) return [];
    const options = row.options as unknown as QuestionOption[];
    return [{
      id: row.id,
      stem: tr(locale, row.stemEn, row.stemBn),
      options: item.order.map((originalIndex) => ({ value: originalIndex, text: options[originalIndex][locale] || options[originalIndex].en })),
    }];
  });

  return (
    <ExamRoom
      locale={locale}
      attemptId={attempt.id}
      title={tr(locale, attempt.exam.titleEn, attempt.exam.titleBn)}
      questions={questions}
      initialAnswers={attempt.answers as Answers}
      remainingMs={Math.max(0, attempt.deadlineAt.getTime() - Date.now())}
    />
  );
}
