"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { isStaffRole } from "@/lib/rbac";

/**
 * Client-side on purpose: public pages stay cacheable because they never read cookies on the server.
 * A plain fetch keeps the auth library out of every public page's JavaScript.
 */
export function AccountLink({ locale, signIn, dashboard, admin, className = "shell-link" }: {
  locale: Locale;
  signIn: string;
  dashboard: string;
  admin: string;
  className?: string;
}) {
  const [account, setAccount] = useState<"none" | "learner" | "staff">("none");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/get-session", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((session) => {
        if (!session) return setAccount("none");
        const role = session.user?.role;
        setAccount(isStaffRole(role) ? "staff" : "learner");
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (account === "staff") {
    return <Link href="/admin" className={className}>{admin}</Link>;
  }
  return account === "learner" ? (
    <Link href={`/${locale}/dashboard`} className={className}>
      {dashboard}
    </Link>
  ) : (
    <Link href={`/${locale}/sign-in`} className={className}>
      {signIn}
    </Link>
  );
}
