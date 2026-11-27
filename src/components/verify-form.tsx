import type { Locale } from "@/lib/i18n";

const COPY = {
  en: { label: "Certificate ID", hint: "You will find it on the certificate, for example HC-2026-7KQ2MXP.", cta: "Verify" },
  bn: { label: "সনদ আইডি", hint: "এটি সনদেই লেখা থাকে, যেমন HC-2026-7KQ2MXP।", cta: "যাচাই করুন" },
};

/** A plain GET form, so verification works even without JavaScript. */
export function VerifyForm({ locale, defaultValue }: { locale: Locale; defaultValue?: string }) {
  const c = COPY[locale];
  return (
    <form action={`/${locale}/verify`} method="get" className="tile grid gap-3">
      <div className="field">
        <label htmlFor="verify-code" className="label">{c.label}</label>
        <input
          id="verify-code"
          name="id"
          className="input font-mono uppercase"
          required
          defaultValue={defaultValue}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="verify-hint"
        />
        <p id="verify-hint" className="hint">{c.hint}</p>
      </div>
      <button type="submit" className="btn btn-primary justify-self-start" data-cta="verify_submit">{c.cta}</button>
    </form>
  );
}
