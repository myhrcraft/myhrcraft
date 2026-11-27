"use client";

import { useActionState } from "react";
import { subscribeAction } from "@/actions/public";
import { Honeypot } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import type { Locale } from "@/lib/i18n";

export function NewsletterForm({ locale, source, label, cta, done }: {
  locale: Locale;
  source: string;
  label: string;
  cta: string;
  done: string;
}) {
  const [state, action] = useActionState(subscribeAction, { ok: false });
  if (state.ok) return <p role="status" className="text-sm text-accent">{done}</p>;
  return (
    <form action={action} className="relative flex flex-wrap gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value={source} />
      <Honeypot />
      <label htmlFor={`news-${source}`} className="sr-only">{label}</label>
      <input
        id={`news-${source}`}
        type="email"
        name="email"
        required
        autoComplete="email"
        spellCheck={false}
        placeholder={label}
        className="input min-w-0 flex-1 basis-44"
      />
      <SubmitButton className="btn btn-secondary">{cta}</SubmitButton>
      {state.error && <p className="error w-full" role="alert">{state.error}</p>}
    </form>
  );
}
