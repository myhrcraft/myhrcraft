import { CheckCircle, Clock, LockSimple } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { startChallengeExamAction } from "@/actions/learning";
import { ChipTaskForm } from "@/components/forms/assignment-form";
import { ChipQuizForm } from "@/components/forms/lesson-quiz-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { LessonBody } from "@/components/lesson-body";
import {
  capstonePercent,
  CAPSTONE_RUBRIC,
  catchUpDeadline,
  chipState,
  QUIZ_PASS_PERCENT,
  type ChipRecord,
} from "@/lib/challenge-logic";
import { db } from "@/lib/db";
import { formatDate, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import type { QuestionOption } from "@/lib/queries";
import { requireUser } from "@/lib/session";

const COPY = {
  en: {
    back: "Back to the board",
    day: "Day",
    min: "min",
    task: "Today's task",
    locked: "This chip is not open yet",
    lockedBody: "It opens on its day, once the previous week's quiz is passed.",
    catchUp: "Counts towards your streak if submitted by",
    late: "This chip is past its catch-up window. Submit it to finish the program, without streak credit.",
    done: "Chip complete. It has turned blue on your board.",
    submit: "Submit and finish this chip",
    resubmit: "Update my answer",
    quizPassed: "You passed, and next week is unlocked.",
    quizFailed: `You need ${QUIZ_PASS_PERCENT}% to unlock next week. Try again.`,
    quizBest: "Your best score",
    noQuiz: "This quiz has no questions yet. Please check back soon.",
    rubric: "How it is graded",
    capstoneScore: "Capstone result",
    awaiting: "Waiting for both assessors to finish grading.",
    examStart: "Start the final exam",
    examAgain: "Take the final exam again",
    examResume: "Resume my exam",
    examPassed: "You passed the final exam with",
    examFailed: "Your last score was",
    attemptsLeft: "Attempts left",
    noAttempts: "You have used all your attempts. Please contact us to arrange another.",
    needCapstone: "Submit your capstone project first.",
    feedback: "Trainer feedback",
    out: "out of 100",
  },
  bn: {
    back: "বোর্ডে ফিরে যান",
    day: "দিন",
    min: "মিনিট",
    task: "আজকের কাজ",
    locked: "এই চিপ এখনো খোলেনি",
    lockedBody: "নির্ধারিত দিনে এবং আগের সপ্তাহের কুইজে পাশ করলে এটি খুলবে।",
    catchUp: "ধারায় গণনা হবে যদি এই সময়ের মধ্যে জমা দেন:",
    late: "এই চিপের সময়সীমা পার হয়েছে। প্রোগ্রাম শেষ করতে জমা দিন, তবে ধারায় গণনা হবে না।",
    done: "চিপ সম্পন্ন। আপনার বোর্ডে এটি নীল হয়েছে।",
    submit: "জমা দিয়ে চিপটি শেষ করুন",
    resubmit: "আমার উত্তর হালনাগাদ করুন",
    quizPassed: "আপনি পাশ করেছেন, পরের সপ্তাহ খুলে গেছে।",
    quizFailed: `পরের সপ্তাহ খুলতে ${QUIZ_PASS_PERCENT}% দরকার। আবার চেষ্টা করুন।`,
    quizBest: "আপনার সেরা নম্বর",
    noQuiz: "এই কুইজে এখনো প্রশ্ন নেই। শিগগিরই আবার দেখুন।",
    rubric: "যেভাবে মূল্যায়ন হয়",
    capstoneScore: "ক্যাপস্টোনের ফল",
    awaiting: "দুইজন মূল্যায়নকারীর নম্বর দেওয়ার অপেক্ষায়।",
    examStart: "চূড়ান্ত পরীক্ষা শুরু করুন",
    examAgain: "আবার চূড়ান্ত পরীক্ষা দিন",
    examResume: "পরীক্ষা চালিয়ে যান",
    examPassed: "আপনি চূড়ান্ত পরীক্ষায় পাশ করেছেন:",
    examFailed: "আপনার সর্বশেষ নম্বর:",
    attemptsLeft: "বাকি সুযোগ",
    noAttempts: "আপনার সব সুযোগ শেষ। আরেকটি সুযোগের জন্য আমাদের সঙ্গে যোগাযোগ করুন।",
    needCapstone: "আগে আপনার ক্যাপস্টোন প্রকল্প জমা দিন।",
    feedback: "প্রশিক্ষকের মতামত",
    out: "১০০-এর মধ্যে",
  },
};

export default async function ChipPage({ params }: { params: Promise<{ locale: string; day: string }> }) {
  const locale = await resolveLocale(params);
  const { day: dayParam } = await params;
  const dayNumber = Number(dayParam);
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 30) notFound();
  const user = await requireUser(locale, `/${locale}/dashboard/challenge/${dayNumber}`);
  const c = COPY[locale];

  const enrollment = await db.challengeEnrollment.findUnique({
    where: { userId: user.id },
    include: { chips: { include: { scores: true } } },
  });
  if (!enrollment) redirect(`/${locale}/dashboard/challenge`);
  const day = await db.challengeDay.findUnique({ where: { day: dayNumber } });
  if (!day) notFound();

  const records = new Map<number, ChipRecord>(enrollment.chips.map((chip) => [chip.day, chip]));
  const now = new Date();
  const state = chipState(dayNumber, enrollment.startsOn, now, records);
  const chip = enrollment.chips.find((item) => item.day === dayNumber);
  const title = tr(locale, day.titleEn, day.titleBn);
  const header = (
    <>
      <Link href={`/${locale}/dashboard/challenge`} className="text-sm text-muted hover:text-accent">{c.back}</Link>
      <p className="mt-3 flex items-center gap-3 text-sm text-muted">
        {c.day} {formatNumber(locale, dayNumber)}
        <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden /> {formatNumber(locale, day.minutes)} {c.min}</span>
      </p>
      <h1 className="mt-1 text-3xl md:text-4xl">{title}</h1>
    </>
  );

  if (state === "locked") {
    return (
      <div className="max-w-3xl">
        {header}
        <div className="card mt-6 p-6">
          <p className="flex items-center gap-2 font-semibold"><LockSimple size={20} aria-hidden /> {c.locked}</p>
          <p className="mt-1 text-muted">{c.lockedBody}</p>
        </div>
      </div>
    );
  }

  const content = <LessonBody locale={locale} videoUrl={day.videoUrl} body={tr(locale, day.contentEn, day.contentBn)} title={title} />;

  if (day.kind === "QUIZ") {
    const questions = await db.question.findMany({ where: { challengeWeek: day.week, status: "PUBLISHED" } });
    return (
      <div className="max-w-3xl">
        {header}
        <div className="mt-5">{content}</div>
        {chip?.quizPercent != null && <p className="tag tag-accent mt-5">{c.quizBest}: {formatNumber(locale, chip.quizPercent)}%</p>}
        <div className="mt-6">
          {questions.length === 0 ? (
            <p className="text-muted">{c.noQuiz}</p>
          ) : (
            <ChipQuizForm
              locale={locale}
              day={dayNumber}
              passedText={c.quizPassed}
              failedText={c.quizFailed}
              questions={questions.map((question) => ({
                id: question.id,
                stem: tr(locale, question.stemEn, question.stemBn),
                options: (question.options as unknown as QuestionOption[]).map((option) => option[locale] || option.en),
              }))}
            />
          )}
        </div>
      </div>
    );
  }

  if (day.kind === "EXAM") {
    const exam = await db.exam.findFirst({ where: { isChallengeFinal: true } });
    const attempts = exam ? await db.examAttempt.findMany({ where: { userId: user.id, examId: exam.id }, orderBy: { startedAt: "desc" } }) : [];
    const open = attempts.find((attempt) => !attempt.submittedAt);
    const last = attempts.find((attempt) => attempt.submittedAt);
    const passed = attempts.find((attempt) => attempt.passed);
    const left = Math.max(0, 2 - attempts.length);
    return (
      <div className="max-w-3xl">
        {header}
        <div className="mt-5">{content}</div>
        {passed ? (
          <p className="mt-6 flex items-center gap-2 font-semibold text-accent"><CheckCircle size={22} aria-hidden /> {c.examPassed} {formatNumber(locale, passed.percent ?? 0)}%</p>
        ) : (
          <div className="mt-6">
            {last && <p className="mb-3 bg-warn-soft p-3">{c.examFailed} {formatNumber(locale, last.percent ?? 0)}%</p>}
            {open ? (
              <Link href={`/${locale}/exam/${open.id}`} className="btn btn-primary">{c.examResume}</Link>
            ) : left > 0 ? (
              <form action={startChallengeExamAction}>
                <input type="hidden" name="locale" value={locale} />
                <SubmitButton>{last ? c.examAgain : c.examStart}</SubmitButton>
                <p className="mt-2 text-sm text-muted">{c.attemptsLeft}: {formatNumber(locale, left)}</p>
              </form>
            ) : (
              <p className="text-muted">{c.noAttempts}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  const capstone = day.kind === "CAPSTONE";
  const capstoneResult = capstone ? capstonePercent(chip && "scores" in chip ? chip.scores : []) : null;

  return (
    <div className="max-w-3xl">
      {header}
      <div className="mt-5">{content}</div>

      {capstone && (
        <div className="card mt-6 p-5">
          <h2 className="text-lg font-semibold">{c.rubric}</h2>
          <ul className="mt-2 space-y-1 text-[0.9375rem]">
            {CAPSTONE_RUBRIC.map((item) => (
              <li key={item.key} className="flex justify-between gap-3"><span>{item[locale]}</span><span className="tabular-nums text-muted">{formatNumber(locale, item.max)}</span></li>
            ))}
          </ul>
          {chip && (
            <p className="mt-3 border-t border-line pt-3 font-semibold">
              {capstoneResult !== null ? `${c.capstoneScore}: ${formatNumber(locale, capstoneResult)} ${c.out}` : c.awaiting}
            </p>
          )}
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-xl">{c.task}</h2>
        <p className="mt-2">{tr(locale, day.taskEn, day.taskBn)}</p>
        {state === "open" && !chip && <p className="mt-2 text-sm text-muted">{c.catchUp} {formatDate(locale, catchUpDeadline(enrollment.startsOn, dayNumber), true)}</p>}
        {state === "missed" && <p className="mt-2 bg-warn-soft p-3 text-[0.9375rem]">{c.late}</p>}
        {chip?.feedback && (
          <div className="card mt-4 p-4">
            <p className="font-semibold">{c.feedback}</p>
            <p className="mt-1">{chip.feedback}</p>
          </div>
        )}
        <div className="mt-4">
          <ChipTaskForm locale={locale} day={dayNumber} previousAnswer={chip?.answer ?? ""} status={chip?.status ?? null} doneText={c.done} submitLabel={chip ? c.resubmit : c.submit} />
        </div>
      </section>
    </div>
  );
}
