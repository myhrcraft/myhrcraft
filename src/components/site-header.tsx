import Link from "next/link";
import { AccountLink } from "@/components/account-link";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { NavLink } from "@/components/nav-link";
import { getDict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";

export function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const d = dict.nav;
  // About us leads the bar: the owner wants it at the top. Blog joins only where the bar has room.
  const links = [
    { href: "/about", label: d.about },
    { href: "/consultancy", label: d.consultancy },
    { href: "/sme-plans", label: d.smePlans },
    { href: "/courses", label: d.courses },
    { href: "/30-day-certification", label: d.thirtyDay },
    { href: "/practice", label: d.practice },
    { href: "/blog", label: d.blog, wide: true },
  ];
  const allLinks = [
    { href: "/about", label: d.about },
    { href: "/consultancy", label: d.consultancy },
    { href: "/sme-plans", label: d.smePlans },
    { href: "/courses", label: d.courses },
    { href: "/offline-courses", label: d.offline },
    { href: "/30-day-certification", label: d.thirtyDay },
    { href: "/practice", label: d.practice },
    { href: "/leaderboard", label: d.leaderboard },
    { href: "/certification-exam", label: d.exam },
    { href: "/blog", label: d.blog },
    { href: "/templates", label: d.templates },
    { href: "/verify", label: d.verify },
    { href: "/contact", label: d.contact },
    { href: "/search", label: d.search },
  ];

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="wrap flex h-16 items-center gap-1 ps-2 md:ps-4">
        <MobileNav locale={locale} links={allLinks} menuLabel={d.menu} closeLabel={d.close} signIn={d.signIn} dashboard={d.dashboard} admin={dict.dash.admin} />
        <Link href={`/${locale}`} aria-label="MYHRCRAFT home" className="me-3 flex h-10 items-center rounded-full px-2">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
          {links.map((link) => (
            <NavLink key={link.href} href={`/${locale}${link.href}`} className={`shell-link ${link.wide ? "hidden 2xl:inline-flex" : ""}`}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <LanguageSwitch locale={locale} label={d.language} aria={d.languageLabel} />
          <span className="hidden md:inline-flex">
            <AccountLink locale={locale} signIn={d.signIn} dashboard={d.dashboard} admin={dict.dash.admin} />
          </span>
          <Link href={`/${locale}/book`} data-cta="header_book_check" className="btn btn-primary btn-sm ms-2 hidden md:inline-flex">
            {d.bookCheck}
          </Link>
        </div>
      </div>
    </header>
  );
}
