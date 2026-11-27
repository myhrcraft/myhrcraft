"use client";

import { ArrowLeft, ArrowRight, Timer, WarningCircle } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { logTabSwitchAction, saveExamAnswerAction, submitExamAction } from "@/actions/learning";
import { formatNumber, type Locale } from "@/lib/i18n";

interface ExamQuestion {
  id: string;
  stem: string;
  options: { value: number; text: string }[];
}

const COPY = {
  en: {
    question: "Question",
    of: "of",
    prev: "Previous",
    next: "Next",
    finish: "Finish the exam",
    confirmTitle: "Finish the exam?",
    unanswered: (n: number) => `You have ${n} unanswered ${n === 1 ? "question" : "questions"}. You cannot change your answers after this.`,
    allDone: "You cannot change your answers after this.",
    keepGoing: "Go back",
    submitNow: "Finish now",
    timeLeft: "Time left",
    saveError: "Your last answer did not save. Check your connection, and it will try again when you answer.",
    tabWarn: "Leaving this tab is recorded for review.",
    palette: "Jump to a question",
  },
  bn: {
    question: "প্রশ্ন",
    of: "/",
    prev: "আগের",
    next: "পরের",
    finish: "পরীক্ষা শেষ করুন",
    confirmTitle: "পরীক্ষা শেষ করবেন?",
    unanswered: (n: number) => `${new Intl.NumberFormat("bn-BD").format(n)}টি প্রশ্নের উত্তর দেওয়া হয়নি। এরপর উত্তর বদলানো যাবে না।`,
    allDone: "এরপর উত্তর বদলানো যাবে না।",
    keepGoing: "ফিরে যান",
    submitNow: "এখনই শেষ করুন",
    timeLeft: "বাকি সময়",
    saveError: "সর্বশেষ উত্তর সংরক্ষণ হয়নি। সংযোগ দেখুন, পরের উত্তরে আবার চেষ্টা হবে।",
    tabWarn: "এই ট্যাব ছাড়লে পর্যালোচনার জন্য রেকর্ড হয়।",
    palette: "প্রশ্নে যান",
  },
};

function clock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ExamRoom({ locale, attemptId, title, questions, initialAnswers, remainingMs }: {
  locale: Locale;
  attemptId: string;
  title: string;
  questions: ExamQuestion[];
  initialAnswers: Record<string, number>;
  remainingMs: number;
}) {
  const c = COPY[locale];
  const [answers, setAnswers] = useState(initialAnswers);
  const [index, setIndex] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(remainingMs);
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submitted = useRef(false);

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    formRef.current?.requestSubmit();
  }, []);

  useEffect(() => {
    // Counting down from the server's figure keeps a wrong device clock from changing the time limit.
    const endsAt = Date.now() + remainingMs;
    const timer = setInterval(() => {
      const left = endsAt - Date.now();
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        submit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingMs, submit]);

  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === "hidden" && !submitted.current) void logTabSwitchAction(attemptId);
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [attemptId]);

  async function choose(questionId: string, value: number) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    try {
      const result = await saveExamAnswerAction(attemptId, questionId, value);
      setSaveFailed(!result.ok);
    } catch {
      setSaveFailed(true);
    }
  }

  const question = questions[index];
  const answeredCount = questions.filter((item) => answers[item.id] !== undefined).length;
  const unanswered = questions.length - answeredCount;
  const low = timeLeft < 5 * 60_000;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-[60px] z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg px-4 py-3 md:-mx-8 md:px-8">
        <p className="min-w-0 flex-1 truncate font-semibold">{title}</p>
        <p className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${low ? "text-warn" : ""}`} role="timer" aria-label={c.timeLeft}>
          <Timer size={20} aria-hidden /> {clock(timeLeft)}
        </p>
      </div>

      <p className="mt-5 text-sm text-muted">
        {c.question} {formatNumber(locale, index + 1)} {c.of} {formatNumber(locale, questions.length)}
      </p>
      <fieldset className="mt-2" key={question.id}>
        <legend className="text-xl leading-snug">{question.stem}</legend>
        <div className="mt-4 grid gap-2">
          {question.options.map((option) => (
            <label key={option.value} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-field border border-line p-3 has-checked:border-accent has-checked:bg-accent-soft">
              <input
                type="radio"
                name={`exam-${question.id}`}
                className="mt-1"
                checked={answers[question.id] === option.value}
                onChange={() => choose(question.id, option.value)}
              />
              <span>{option.text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {saveFailed && <p role="alert" className="error mt-3 flex items-center gap-2"><WarningCircle size={18} aria-hidden /> {c.saveError}</p>}

      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <button type="button" className="btn btn-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ArrowLeft size={18} aria-hidden /> {c.prev}
        </button>
        {index < questions.length - 1 ? (
          <button type="button" className="btn btn-secondary" onClick={() => setIndex(index + 1)}>
            {c.next} <ArrowRight size={18} aria-hidden />
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.showModal()}>{c.finish}</button>
        )}
      </div>

      <nav aria-label={c.palette} className="mt-8 border-t border-line pt-5">
        <p className="mb-2 text-sm text-muted">{c.palette}</p>
        <ol className="flex flex-wrap gap-1.5">
          {questions.map((item, position) => {
            const answered = answers[item.id] !== undefined;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setIndex(position)}
                  aria-current={position === index ? "true" : undefined}
                  aria-label={`${c.question} ${position + 1}`}
                  className={`size-10 rounded-full border text-sm font-semibold tabular-nums ${position === index ? "border-ink" : "border-line"} ${answered ? "bg-accent-soft" : ""}`}
                >
                  {formatNumber(locale, position + 1)}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-muted">{c.tabWarn}</p>
        {index < questions.length - 1 && (
          <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={() => dialogRef.current?.showModal()}>{c.finish}</button>
        )}
      </nav>

      <dialog ref={dialogRef} aria-labelledby="finish-title" className="m-auto max-w-md bg-surface p-6 text-ink">
        <h2 id="finish-title" className="text-xl">{c.confirmTitle}</h2>
        <p className="mt-2 text-muted">{unanswered > 0 ? c.unanswered(unanswered) : c.allDone}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => dialogRef.current?.close()}>{c.keepGoing}</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={submit}>{c.submitNow}</button>
        </div>
      </dialog>

      <form ref={formRef} action={submitExamAction} hidden>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="attemptId" value={attemptId} />
      </form>
    </div>
  );
}
