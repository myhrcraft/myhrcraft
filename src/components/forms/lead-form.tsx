"use client";

import { CheckCircle } from "@phosphor-icons/react";
import { useActionState, type ReactNode } from "react";
import { submitLeadAction, type LeadState } from "@/actions/public";
import { Honeypot, SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import type { Dict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";

type LeadField = "company" | "size" | "message";

/** Short by default: name, phone or email, company and size, as the CTA rules ask. */
export function LeadForm({ locale, dict, kind, source, submit, reassurance, successTitle, successBody, fields = ["company", "size"], hidden, messageLabel, children }: {
  locale: Locale;
  dict: Dict["form"];
  kind: string;
  source: string;
  submit: string;
  reassurance?: string;
  successTitle: string;
  successBody: string;
  fields?: LeadField[];
  hidden?: Record<string, string>;
  messageLabel?: string;
  children?: ReactNode;
}) {
  const [state, action] = useActionState<LeadState, FormData>(submitLeadAction, {});
  // Template downloads are gated by email; everything else needs a phone number to call back on.
  const emailGate = kind === "TEMPLATE";

  if (state.ok) {
    return (
      <div role="status" className="rounded-card border border-accent bg-accent-soft p-5">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle size={20} className="text-accent" aria-hidden />
          {successTitle}
        </p>
        <p className="mt-1 text-sm">{successBody}</p>
        {state.link && (
          <a href={state.link} className="btn btn-primary mt-4">{state.linkLabel}</a>
        )}
      </div>
    );
  }

  const errors = state.errors ?? {};
  return (
    <form action={action} className="relative grid gap-4" noValidate={false}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="source" value={source} />
      {hidden && Object.entries(hidden).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
      <Honeypot />
      <TextField name="name" label={dict.name} autoComplete="name" required maxLength={120} error={errors.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="phone" type="tel" label={dict.phone} autoComplete="tel" inputMode="tel" required={!emailGate} optionalLabel={emailGate ? dict.optional : undefined} maxLength={20} error={errors.phone} />
        <TextField name="email" type="email" label={dict.email} autoComplete="email" spellCheck={false} required={emailGate} optionalLabel={emailGate ? undefined : dict.optional} maxLength={160} error={errors.email} />
      </div>
      {(fields.includes("company") || fields.includes("size")) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.includes("company") && (
            <TextField name="company" label={dict.company} autoComplete="organization" maxLength={160} error={errors.company} />
          )}
          {fields.includes("size") && (
            <SelectField name="companySize" label={dict.size} placeholder="" options={dict.sizes.map((value) => ({ value, label: value }))} />
          )}
        </div>
      )}
      {fields.includes("message") && <TextArea name="message" label={messageLabel ?? dict.message} maxLength={2000} rows={4} error={errors.message} />}
      {children}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div>
        <SubmitButton pending={dict.sending}>{submit}</SubmitButton>
        {reassurance && <p className="mt-2 text-sm text-muted">{reassurance}</p>}
      </div>
    </form>
  );
}
