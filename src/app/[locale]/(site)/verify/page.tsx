import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CtaPair } from "@/components/page-cta";
import { VerifyForm } from "@/components/verify-form";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    title: "Verify a MYHRCRAFT certificate",
    desc: "Check any MYHRCRAFT certificate by its ID or QR code. See the holder's name, course, competencies and date.",
    body: "Enter the ID printed on the certificate. Scanning the QR code on the certificate opens the same check.",
    primary: "Get certified yourself",
    secondary: "Hire certified HR talent",
  },
  bn: {
    title: "MYHRCRAFT সনদ যাচাই করুন",
    desc: "আইডি বা QR কোড দিয়ে যেকোনো MYHRCRAFT সনদ যাচাই করুন। সনদধারীর নাম, কোর্স, দক্ষতা ও তারিখ দেখুন।",
    body: "সনদে ছাপা আইডি লিখুন। সনদের QR কোড স্ক্যান করলেও একই যাচাই পেজ খুলবে।",
    primary: "নিজে সনদ অর্জন করুন",
    secondary: "সনদপ্রাপ্ত HR কর্মী নিয়োগ দিন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/verify", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function VerifyPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ id?: string }> }) {
  const locale = await resolveLocale(params);
  const { id } = await searchParams;
  if (id?.trim()) redirect(`/${locale}/verify/${encodeURIComponent(id.trim().toUpperCase())}`);
  const c = COPY[locale];
  return (
    <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-2">
      <div>
        <h1 className="display">{c.title}</h1>
        <p className="lede mt-5">{c.body}</p>
        <div className="mt-8">
          <CtaPair
            locale={locale}
            primary={{ href: "/certification-exam", label: c.primary, id: "verify_get_certified" }}
            secondary={{ href: "/contact", label: c.secondary, id: "verify_hire_talent" }}
          />
        </div>
      </div>
      <VerifyForm locale={locale} />
    </div>
  );
}
