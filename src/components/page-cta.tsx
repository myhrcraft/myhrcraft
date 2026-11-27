import { WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { getDict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";
import type { Settings } from "@/lib/settings";

export interface CtaAction {
  href: string;
  label: string;
  id: string;
}

function isExternal(href: string) {
  return /^https?:/.test(href);
}

/** Pair of page-level CTAs: one filled button, one outline, per the CTA rules. */
export function CtaPair({ locale, primary, secondary, reassurance }: {
  locale: Locale;
  primary: CtaAction;
  secondary?: CtaAction;
  reassurance?: string;
}) {
  return (
    <div>
      <div className="btn-set">
        <Link href={`/${locale}${primary.href}`} data-cta={primary.id} className="btn btn-primary">{primary.label}</Link>
        {secondary &&
          (isExternal(secondary.href) ? (
            <a href={secondary.href} data-cta={secondary.id} className="btn btn-secondary">{secondary.label}</a>
          ) : (
            <Link href={`/${locale}${secondary.href}`} data-cta={secondary.id} className="btn btn-secondary">{secondary.label}</Link>
          ))}
      </div>
      {reassurance && <p className="mt-3 text-sm text-muted">{reassurance}</p>}
    </div>
  );
}

/** End-of-page band plus the sticky bottom bar on phones. Every public page closes with this. */
export function EndCta({ locale, settings, heading, body, primary, secondary, reassurance }: {
  locale: Locale;
  settings: Settings;
  heading: string;
  body?: string;
  primary: CtaAction;
  secondary?: CtaAction;
  reassurance?: string;
}) {
  return (
    <>
      <section className="theme-action">
        <div className="wrap grid gap-x-8 gap-y-8 py-12 md:py-20 lg:grid-cols-16 lg:items-end">
          <div className="lg:col-span-10">
            <h2 className="section-title">{heading}</h2>
            {body && <p className="lede mt-4">{body}</p>}
          </div>
          <div className="lg:col-span-6 lg:justify-self-end">
            <CtaPair
              locale={locale}
              primary={{ ...primary, id: `${primary.id}_end` }}
              secondary={secondary && { ...secondary, id: `${secondary.id}_end` }}
              reassurance={reassurance}
            />
          </div>
        </div>
      </section>
      <MobileCtaBar locale={locale} settings={settings} primary={primary} />
    </>
  );
}

export function MobileCtaBar({ locale, settings, primary }: { locale: Locale; settings: Settings; primary: CtaAction }) {
  const d = getDict(locale).common;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t border-line bg-bg/95 px-3 pt-2.5 pb-2.5 backdrop-blur-md md:hidden no-print">
      <Link href={`/${locale}${primary.href}`} data-cta={`${primary.id}_sticky`} className="btn btn-primary flex-1 whitespace-normal">
        {primary.label}
      </Link>
      {settings.whatsapp && <WhatsAppLink number={settings.whatsapp} label={d.whatsapp} />}
    </div>
  );
}

export function WhatsAppLink({ number, label }: { number: string; label: string }) {
  return (
    <a
      href={`https://wa.me/${number.replace(/\D/g, "")}`}
      aria-label={label}
      data-cta="whatsapp"
      rel="noopener"
      className="btn btn-secondary bg-bg px-3.5"
    >
      <WhatsappLogo size={22} />
    </a>
  );
}

/** Floating WhatsApp button for wider screens; phones get it in the sticky bar instead. */
export function WhatsAppFloat({ locale, settings }: { locale: Locale; settings: Settings }) {
  if (!settings.whatsapp) return null;
  const label = getDict(locale).common.whatsapp;
  return (
    <a
      href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
      aria-label={label}
      title={label}
      data-cta="whatsapp_float"
      rel="noopener"
      className="fixed bottom-5 end-5 z-10 hidden size-14 items-center justify-center rounded-full bg-action text-[var(--action-ink)] shadow-[0_12px_30px_-10px_rgb(13_26_19/0.45)] transition-transform hover:scale-105 hover:bg-[var(--action-hover)] md:inline-flex no-print"
    >
      <WhatsappLogo size={24} />
    </a>
  );
}
