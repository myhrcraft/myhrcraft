import { AuthShell } from "@/components/page-hero";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/forms/auth-forms";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const TITLE = { en: "Set a new password", bn: "নতুন পাসওয়ার্ড দিন" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/reset-password", title: TITLE[locale], description: TITLE[locale], noindex: true });
}

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const locale = await resolveLocale(params);
  const { token } = await searchParams;
  const form = <ResetPasswordForm locale={locale} token={token ?? ""} />;
  return (
    <AuthShell locale={locale} title={TITLE[locale]}>{form}</AuthShell>
  );
}
