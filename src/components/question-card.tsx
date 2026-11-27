"use client";

import { CheckCircle, XCircle } from "@phosphor-icons/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { answerPracticeAction, type PracticeResult } from "@/actions/learning";
import type { Locale } from "@/lib/i18n";

interface Props {
  locale: Locale;
  slug: string;
  stem: string;
  options: string[];
  heading?: "h2" | "h3" | "h1";
}

const COPY = {
  en: {
    check: "Check my answer",
    correct: "Correct",
    wrong: "Not quite",
    pick: "Choose an answer first.",
    earned: (n: number) => `You earned ${n} points.`,
    already: "You already earned points for this question.",
    guest: "Create a free account to keep your points and join the leaderboard.",
    signUp: "Create a free account",
    next: "More questions",
    answerWas: "The correct answer is highlighted in blue.",
  },
  bn: {
    check: "উত্তর যাচাই করুন",
    correct: "সঠিক",
    wrong: "সঠিক হয়নি",
    pick: "আগে একটি উত্তর বেছে নিন।",
    earned: (n: number) => `আপনি ${new Intl.NumberFormat("bn-BD").format(n)} পয়েন্ট পেয়েছেন।`,
    already: "এই প্রশ্নের জন্য আপনি আগেই পয়েন্ট পেয়েছেন।",
    guest: "পয়েন্ট জমাতে ও লিডারবোর্ডে যোগ দিতে একটি ফ্রি অ্যাকাউন্ট খুলুন।",
    signUp: "ফ্রি অ্যাকাউন্ট খুলুন",
    next: "আরও প্রশ্ন",
    answerWas: "সঠিক উত্তরটি নীল রঙে দেখানো হয়েছে।",
  },
};

export function QuestionCard({ locale, slug, stem, options, heading: Heading = "h3" }: Props) {
  const copy = COPY[locale];
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (selected === null) {
      setMessage(copy.pick);
      return;
    }
    setMessage(null);
    start(async () => setResult(await answerPracticeAction(slug, selected, locale)));
  }

  return (
    <form onSubmit={submit}>
      <Heading className="text-xl leading-snug md:text-2xl" id={`stem-${slug}`}>{stem}</Heading>
      <fieldset className="mt-5 grid gap-3" aria-labelledby={`stem-${slug}`} disabled={Boolean(result)}>
        {options.map((option, index) => {
          const isCorrect = result && result.correctIndex === index;
          const isWrongPick = result && selected === index && !result.correct;
          return (
            <label
              key={index}
              className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-field p-3 transition-colors ${
                isCorrect
                  ? "bg-accent-soft shadow-[inset_0_0_0_1px_var(--accent)]"
                  : isWrongPick
                    ? "bg-warn-soft shadow-[inset_0_0_0_1px_var(--warn)]"
                    : selected === index
                      ? "bg-sunken shadow-[inset_0_0_0_2px_var(--accent)]"
                      : "bg-sunken hover:bg-sunken-hover"
              }`}
            >
              <input
                type="radio"
                name={`answer-${slug}`}
                className="mt-1"
                checked={selected === index}
                onChange={() => setSelected(index)}
              />
              <span>{option}</span>
            </label>
          );
        })}
      </fieldset>
      {message && <p className="error mt-2" role="alert">{message}</p>}
      {!result && (
        <button type="submit" className="btn btn-primary mt-5" disabled={pending} data-cta="practice_check_answer">
          {copy.check}
        </button>
      )}
      {result && (
        <div role="status" className="mt-4 rounded-card bg-sunken p-4">
          <p className="flex items-center gap-2 font-semibold">
            {result.correct ? <CheckCircle size={20} className="text-accent" aria-hidden /> : <XCircle size={20} className="text-warn" aria-hidden />}
            {result.correct ? copy.correct : copy.wrong}
          </p>
          {!result.correct && <p className="mt-1 text-sm">{copy.answerWas}</p>}
          <p className="mt-2 text-[0.9375rem]">{result.explanation}</p>
          {result.pointsEarned > 0 && <p className="mt-2 text-sm font-semibold text-accent">{copy.earned(result.pointsEarned)}</p>}
          {result.alreadyEarned && <p className="mt-2 text-sm text-muted">{copy.already}</p>}
          {result.guest && (
            <p className="mt-2 text-sm">
              {copy.guest}{" "}
              <Link href={`/${locale}/sign-up`} className="link" data-cta="practice_guest_signup">{copy.signUp}</Link>
            </p>
          )}
        </div>
      )}
    </form>
  );
}
