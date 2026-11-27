import { Certificate, ClipboardText, GraduationCap, House, Receipt, ShieldCheck, Target, UserCircle, Exam } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { PreviewBar } from "@/components/preview-bar";
import { NavLink } from "@/components/nav-link";
import { getDict } from "@/lib/dict";
import { resolveLocale } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";

// Everything signed-in reads the session cookie.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard`);
  const dict = getDict(locale);
  const d = dict.dash;
  const links = [
    { href: "/dashboard", label: d.overview, icon: House },
    { href: "/dashboard/courses", label: d.courses, icon: GraduationCap },
    { href: "/dashboard/challenge", label: d.challenge, icon: Target },
    { href: "/practice", label: d.practice, icon: ClipboardText },
    { href: "/dashboard/exams", label: d.exams, icon: Exam },
    { href: "/dashboard/certificates", label: d.certificates, icon: Certificate },
    { href: "/dashboard/orders", label: d.orders, icon: Receipt },
    { href: "/dashboard/profile", label: d.profile, icon: UserCircle },
  ];
  return (
    <>
      <PreviewBar locale={locale} />
      <header className="sticky top-0 z-20 border-b border-line bg-surface no-print">
        <div className="flex h-12 items-stretch justify-between gap-3 ps-4">
          <Link href={`/${locale}`} aria-label="MYHRCRAFT home" className="flex items-center"><Logo /></Link>
          <div className="flex items-stretch">
            {isStaffRole(user.role) && (
              <Link href="/admin" className="shell-link gap-2"><ShieldCheck size={16} aria-hidden /> <span className="hidden sm:inline">{d.admin}</span></Link>
            )}
            <LanguageSwitch locale={locale} label={dict.nav.language} aria={dict.nav.languageLabel} />
            <SignOutButton locale={locale} label={d.signOut} />
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <nav aria-label={d.overview} className="no-print border-b border-line lg:w-56 lg:flex-none lg:border-b-0 lg:border-e">
          <ul className="flex overflow-x-auto lg:sticky lg:top-12 lg:flex-col lg:py-2">
            {links.map(({ href, label, icon: Icon }) => (
              <li key={href} className="flex-none">
                <NavLink href={`/${locale}${href}`} exact={href === "/dashboard"} className="side-link">
                  <Icon size={18} aria-hidden className="text-muted" /> {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </>
  );
}
