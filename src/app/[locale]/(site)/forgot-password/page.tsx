import { AuthShell } from "@/components/page-hero";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forms/auth-forms";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const TITLE = { en: "Forgot your password?", bn: "পাসওয়ার্ড ভুলে গেছেন?" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/forgot-password", title: TITLE[locale], description: TITLE[locale], noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const form = <ForgotPasswordForm locale={locale} />;
  return (
    <AuthShell locale={locale} title={TITLE[locale]}>{form}</AuthShell>
  );
}
