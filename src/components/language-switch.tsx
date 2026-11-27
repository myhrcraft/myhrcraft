"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export function LanguageSwitch({ locale, label, aria }: { locale: Locale; label: string; aria: string }) {
  const pathname = usePathname();
  const other = locale === "en" ? "bn" : "en";
  const href = pathname.replace(/^\/(en|bn)(?=\/|$)/, `/${other}`);
  return (
    <Link
      href={href}
      hrefLang={other}
      lang={other}
      aria-label={aria}
      onClick={() => {
        document.cookie = `hrcraft_locale=${other}; path=/; max-age=31536000; samesite=lax`;
      }}
      className="shell-link"
    >
      {label}
    </Link>
  );
}
