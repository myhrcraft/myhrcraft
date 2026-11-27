import { AuthShell } from "@/components/page-hero";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { googleEnabled } from "@/lib/auth";
import { getSessionUser } from "@/lib/session";
import { SignInForm } from "@/components/forms/auth-forms";
import { PreviewAccounts } from "@/components/preview-accounts";
import { resolveLocale } from "@/lib/i18n";
import { PREVIEW } from "@/lib/preview";
import { pageMeta } from "@/lib/seo";
import { isStaffRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const TITLE = { en: "Sign in", bn: "সাইন ইন" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/sign-in", title: TITLE[locale], description: TITLE[locale], noindex: true });
}

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; switch?: string }> }) {
  const locale = await resolveLocale(params);
  const { next, switch: switching } = await searchParams;
  // Only same-site paths are accepted, so this cannot be used as an open redirect.
  const explicit = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const target = explicit ?? `/${locale}/dashboard`;
  const user = await getSessionUser();
  const isStaff = isStaffRole(user?.role);
  if (user && !(PREVIEW && switching)) redirect(explicit ?? (isStaff ? "/admin" : target));
  return (
    <AuthShell locale={locale} title={TITLE[locale]}>
      <SignInForm locale={locale} next={target} staffHome={explicit ? undefined : "/admin"} google={googleEnabled} />
      <PreviewAccounts signedInAs={user?.email} />
    </AuthShell>
  );
}
