import Link from "next/link";
import { Logo } from "@/components/logo";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { getDict } from "@/lib/dict";
import { formatNumber, tr, type Locale } from "@/lib/i18n";
import type { Settings } from "@/lib/settings";

export function SiteFooter({ locale, settings }: { locale: Locale; settings: Settings }) {
  const dict = getDict(locale);
  const d = dict.footer;
  const n = dict.nav;
  const columns = [
    {
      title: d.services,
      links: [
        { href: "/consultancy", label: n.consultancy },
        { href: "/sme-plans", label: n.smePlans },
        { href: "/book", label: n.bookCheck },
        { href: "/health-check", label: locale === "bn" ? "HR হেলথ চেক" : "HR health check" },
      ],
    },
    {
      title: d.learn,
      links: [
        { href: "/courses", label: n.courses },
        { href: "/offline-courses", label: n.offline },
        { href: "/30-day-certification", label: n.thirtyDay },
        { href: "/practice", label: n.practice },
        { href: "/leaderboard", label: n.leaderboard },
        { href: "/certification-exam", label: n.exam },
        { href: "/verify", label: n.verify },
      ],
    },
    {
      title: d.company,
      links: [
        { href: "/about", label: n.about },
        { href: "/blog", label: n.blog },
        { href: "/templates", label: n.templates },
        { href: "/contact", label: n.contact },
        { href: "/privacy", label: d.privacy },
        { href: "/terms", label: d.terms },
        { href: "/refund", label: d.refund },
        { href: "/quality-policy", label: d.quality },
      ],
    },
  ];
  const address = tr(locale, settings.addressEn, settings.addressBn);

  return (
    <footer className="theme-dark mt-auto pb-16 md:pb-0">
      <div className="wrap grid gap-x-8 gap-y-10 py-12 md:grid-cols-3 lg:grid-cols-16 lg:py-16">
        <div className="md:col-span-3 lg:col-span-7">
          <Logo />
          <p className="mt-4 max-w-[38ch] text-sm text-muted">{d.tagline}</p>
          <address className="mt-4 space-y-1 text-sm not-italic text-muted">
            {address && <p>{address}</p>}
            {settings.phone && <p><a href={`tel:${settings.phone}`} className="hover:text-ink hover:underline">{settings.phone}</a></p>}
            {settings.email && <p><a href={`mailto:${settings.email}`} className="hover:text-ink hover:underline">{settings.email}</a></p>}
          </address>
          <div className="mt-8 max-w-md">
            <p className="text-sm font-semibold">{d.newsletterTitle}</p>
            <p className="mb-3 mt-1 text-sm text-muted">{d.newsletterBody}</p>
            <NewsletterForm locale={locale} source="footer" label={d.email} cta={d.newsletterCta} done={d.newsletterDone} />
          </div>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="lg:col-span-3">
            <p className="mb-3 text-sm font-semibold">{column.title}</p>
            <ul className="space-y-1 text-sm text-muted">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={`/${locale}${link.href}`} className="inline-block py-1 hover:text-ink hover:underline">{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-4 text-sm text-muted">
          <p>© {formatNumber(locale, new Date().getFullYear()).replace(/[,،]/g, "")} MYHRCRAFT. {d.rights}</p>
          <p className="flex gap-4">
            {settings.linkedin && <a href={settings.linkedin} rel="noopener" className="hover:text-ink hover:underline">LinkedIn</a>}
            {settings.facebook && <a href={settings.facebook} rel="noopener" className="hover:text-ink hover:underline">Facebook</a>}
          </p>
        </div>
      </div>
    </footer>
  );
}
