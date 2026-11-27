"use client";

import { useActionState } from "react";
import { submitChipQuizAction, submitLessonQuizAction, type ChipQuizState, type LessonQuizState } from "@/actions/learning";
import { SubmitButton } from "@/components/forms/submit-button";
import { formatNumber, type Locale } from "@/lib/i18n";

interface QuizQuestion {
  id: string;
  stem: string;
  options: string[];
}

const COPY = {
  en: { submit: "Submit quiz", retake: "Try again", passed: "You passed with", failed: "You scored", needs: "Review the lessons and try again.", best: "Your best score", wrong: "The correct answer is highlighted." },
  bn: { submit: "কুইজ জমা দিন", retake: "আবার চেষ্টা করুন", passed: "আপনি পাশ করেছেন:", failed: "আপনার নম্বর:", needs: "লেসনগুলো আবার দেখে চেষ্টা করুন।", best: "আপনার সেরা নম্বর", wrong: "সঠিক উত্তরটি চিহ্নিত করা হয়েছে।" },
};

function Questions({ questions, review }: { questions: QuizQuestion[]; review?: LessonQuizState["review"] }) {
  return (
    <ol className="space-y-6">
      {questions.map((question, index) => {
        const result = review?.find((item) => item.id === question.id);
        return (
          <li key={question.id}>
            <fieldset>
              <legend className="font-semibold">{index + 1}. {question.stem}</legend>
              <div className="mt-2 grid gap-2">
                {question.options.map((option, optionIndex) => (
                  <label
                    key={optionIndex}
                    className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-field border p-3 has-checked:border-ink ${result?.correctIndex === optionIndex ? "border-accent! bg-accent-soft" : "border-line"}`}
                  >
                    <input type="radio" name={`q-${question.id}`} value={optionIndex} required className="mt-1" defaultChecked={result?.selected === optionIndex} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              {result && <p className="mt-2 text-sm text-muted">{result.explanation}</p>}
            </fieldset>
          </li>
        );
      })}
    </ol>
  );
}

export function LessonQuizForm({ locale, lessonId, questions, bestScore }: { locale: Locale; lessonId: string; questions: QuizQuestion[]; bestScore: number | null }) {
  const c = COPY[locale];
  const [state, action] = useActionState<LessonQuizState, FormData>(submitLessonQuizAction, {});
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="locale" value={locale} />
      {bestScore !== null && state.percent === undefined && <p className="tag tag-accent">{c.best}: {formatNumber(locale, bestScore)}%</p>}
      {state.percent !== undefined && (
        <p role="status" className={`rounded-card p-4 font-semibold ${state.passed ? "bg-accent-soft" : "bg-warn-soft"}`}>
          {state.passed ? c.passed : c.failed} {formatNumber(locale, state.percent)}%. {!state.passed && c.needs}
        </p>
      )}
      <Questions questions={questions} review={state.review} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <SubmitButton>{state.percent !== undefined ? c.retake : c.submit}</SubmitButton>
    </form>
  );
}

export function ChipQuizForm({ locale, day, questions, passedText, failedText }: { locale: Locale; day: number; questions: QuizQuestion[]; passedText: string; failedText: string }) {
  const c = COPY[locale];
  const [state, action] = useActionState<ChipQuizState, FormData>(submitChipQuizAction, {});
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="day" value={day} />
      {state.percent !== undefined && (
        <p role="status" className={`rounded-card p-4 font-semibold ${state.passed ? "bg-accent-soft" : "bg-warn-soft"}`}>
          {formatNumber(locale, state.percent)}%. {state.passed ? passedText : failedText}
        </p>
      )}
      <Questions questions={questions} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <SubmitButton>{state.percent !== undefined ? c.retake : c.submit}</SubmitButton>
    </form>
  );
}
