import { AuthShell } from "@/components/page-hero";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { googleEnabled } from "@/lib/auth";
import { getSessionUser } from "@/lib/session";
import { SignUpForm } from "@/components/forms/auth-forms";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const TITLE = { en: "Create your free account", bn: "ফ্রি অ্যাকাউন্ট খুলুন" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/sign-up", title: TITLE[locale], description: TITLE[locale], noindex: true });
}

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const locale = await resolveLocale(params);
  const { next } = await searchParams;
  // Only same-site paths are accepted, so this cannot be used as an open redirect.
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : `/${locale}/dashboard`;
  const user = await getSessionUser();
  if (user) redirect(target);
  const form = <SignUpForm locale={locale} next={target} google={googleEnabled} />;
  return (
    <AuthShell locale={locale} title={TITLE[locale]}>{form}</AuthShell>
  );
}
