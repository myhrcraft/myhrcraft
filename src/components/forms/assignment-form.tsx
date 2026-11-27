"use client";

import { CheckCircle } from "@phosphor-icons/react";
import { useActionState } from "react";
import { submitAssignmentAction, submitChipAction, type WorkState } from "@/actions/learning";
import { SubmitButton } from "@/components/forms/submit-button";
import type { Locale } from "@/lib/i18n";

const COPY = {
  en: { answer: "Your answer", file: "Attach a file (PDF, Word, Excel or image, up to 10 MB)", send: "Submit my work", sending: "Uploading", saved: "Submitted. Your trainer will review it.", resubmit: "Submit again", APPROVED: "Approved by your trainer", CHANGES: "Your trainer asked for changes", SUBMITTED: "Submitted, waiting for review" },
  bn: { answer: "আপনার উত্তর", file: "ফাইল যুক্ত করুন (PDF, Word, Excel বা ছবি, সর্বোচ্চ ১০ MB)", send: "আমার কাজ জমা দিন", sending: "আপলোড হচ্ছে", saved: "জমা হয়েছে। প্রশিক্ষক পর্যালোচনা করবেন।", resubmit: "আবার জমা দিন", APPROVED: "প্রশিক্ষক অনুমোদন করেছেন", CHANGES: "প্রশিক্ষক পরিবর্তন চেয়েছেন", SUBMITTED: "জমা হয়েছে, পর্যালোচনার অপেক্ষায়" },
};

function WorkForm({ locale, action, hidden, previousAnswer, status, submitLabel, successText }: {
  locale: Locale;
  action: (payload: FormData) => void;
  hidden: Record<string, string>;
  previousAnswer: string;
  status: "SUBMITTED" | "APPROVED" | "CHANGES" | null;
  submitLabel?: string;
  successText?: React.ReactNode;
}) {
  const c = COPY[locale];
  return (
    <form action={action} className="grid gap-4">
      {Object.entries(hidden).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
      <input type="hidden" name="locale" value={locale} />
      {status && <p className={`tag ${status === "CHANGES" ? "tag-warn" : "tag-accent"} justify-self-start`}>{c[status]}</p>}
      {successText}
      <div className="field">
        <label htmlFor="answer" className="label">{c.answer}</label>
        <textarea id="answer" name="answer" className="input" rows={6} defaultValue={previousAnswer} />
      </div>
      <div className="field">
        <label htmlFor="file" className="label">{c.file}</label>
        <input id="file" name="file" type="file" className="input" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt" />
      </div>
      <SubmitButton pending={c.sending} className="btn btn-primary justify-self-start">{submitLabel ?? (status ? c.resubmit : c.send)}</SubmitButton>
    </form>
  );
}

export function AssignmentForm({ locale, lessonId, previousAnswer, status }: { locale: Locale; lessonId: string; previousAnswer: string; status: "SUBMITTED" | "APPROVED" | "CHANGES" | null }) {
  const [state, action] = useActionState<WorkState, FormData>(submitAssignmentAction, {});
  const c = COPY[locale];
  return (
    <WorkForm
      locale={locale}
      action={action}
      hidden={{ lessonId }}
      previousAnswer={previousAnswer}
      status={status}
      successText={
        <>
          {state.ok && <p role="status" className="flex items-center gap-2 font-semibold text-accent"><CheckCircle size={20} aria-hidden /> {c.saved}</p>}
          {state.error && <p role="alert" className="error">{state.error}</p>}
        </>
      }
    />
  );
}

export function ChipTaskForm({ locale, day, previousAnswer, status, doneText, submitLabel }: { locale: Locale; day: number; previousAnswer: string; status: "SUBMITTED" | "APPROVED" | "CHANGES" | null; doneText: string; submitLabel: string }) {
  const [state, action] = useActionState<WorkState, FormData>(submitChipAction, {});
  return (
    <WorkForm
      locale={locale}
      action={action}
      hidden={{ day: String(day) }}
      previousAnswer={previousAnswer}
      status={status}
      submitLabel={submitLabel}
      successText={
        <>
          {state.ok && <p role="status" className="flex items-center gap-2 font-semibold text-accent"><CheckCircle size={20} aria-hidden /> {doneText}</p>}
          {state.error && <p role="alert" className="error">{state.error}</p>}
        </>
      }
    />
  );
}
