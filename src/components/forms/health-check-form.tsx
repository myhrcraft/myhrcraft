"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitHealthCheckAction, type HealthCheckState } from "@/actions/public";
import { Honeypot, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { HEALTH_CHECK } from "@/content/health-check";
import type { Dict } from "@/lib/dict";
import { formatNumber, type Locale } from "@/lib/i18n";

const COPY = {
  en: { yours: "Your details", submit: "See my score", score: "Your HR health score", of: "out of 100", email: "We have also emailed this report to you.", book: "Book a free HR check", reassure: "Free, 30 minutes, no obligation" },
  bn: { yours: "আপনার তথ্য", submit: "আমার স্কোর দেখুন", score: "আপনার HR হেলথ স্কোর", of: "১০০-এর মধ্যে", email: "এই রিপোর্ট আপনার ইমেইলেও পাঠানো হয়েছে।", book: "ফ্রি HR চেক বুক করুন", reassure: "ফ্রি, ৩০ মিনিট, কোনো বাধ্যবাধকতা নেই" },
};

export function HealthCheckForm({ locale, dict }: { locale: Locale; dict: Dict["form"] }) {
  const [state, action] = useActionState<HealthCheckState, FormData>(submitHealthCheckAction, {});
  const c = COPY[locale];

  if (state.ok && state.band) {
    return (
      <div role="status" className="card p-6 md:p-8">
        <p className="text-sm font-semibold text-muted">{c.score}</p>
        <p className="mt-1 text-6xl text-accent">
          {formatNumber(locale, state.score ?? 0)} <span className="text-lg font-normal text-muted">{c.of}</span>
        </p>
        <p className="mt-4 max-w-[60ch]">{HEALTH_CHECK.bands[state.band][locale]}</p>
        <p className="mt-2 text-sm text-muted">{c.email}</p>
        <Link href={`/${locale}/book`} className="btn btn-primary mt-6" data-cta="health_check_book">{c.book}</Link>
        <p className="mt-2 text-sm text-muted">{c.reassure}</p>
      </div>
    );
  }

  return (
    <form action={action} className="relative space-y-8">
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <ol className="space-y-6">
        {HEALTH_CHECK.questions.map((question, index) => (
          <li key={index}>
            <fieldset>
              <legend className="font-semibold">{formatNumber(locale, index + 1)}. {question.q[locale]}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {HEALTH_CHECK.answers.map((answer) => (
                  <label key={answer.value} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-line px-4 has-checked:border-accent has-checked:bg-accent-soft">
                    <input type="radio" name={`q${index}`} value={answer.value} required />
                    {answer[locale]}
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <fieldset className="card grid gap-4 p-5">
        <legend className="px-1 font-semibold">{c.yours}</legend>
        <TextField name="name" label={dict.name} autoComplete="name" required />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="email" type="email" label={dict.email} autoComplete="email" required spellCheck={false} />
          <TextField name="phone" type="tel" label={dict.phone} autoComplete="tel" optionalLabel={dict.optional} />
        </div>
        <TextField name="company" label={dict.company} autoComplete="organization" optionalLabel={dict.optional} />
      </fieldset>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div>
        <SubmitButton pending={dict.sending}>{c.submit}</SubmitButton>
        <p className="mt-2 text-sm text-muted">{dict.consent}</p>
      </div>
    </form>
  );
}
