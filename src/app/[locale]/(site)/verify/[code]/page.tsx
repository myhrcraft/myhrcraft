import { SealCheck, ShieldWarning, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { CtaPair } from "@/components/page-cta";
import { VerifyForm } from "@/components/verify-form";
import { db } from "@/lib/db";
import { formatDate, resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

// Never cached: a revoked certificate must show as revoked straight away.
export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string; code: string }>;

const COPY = {
  en: {
    title: "Certificate check",
    desc: "MYHRCRAFT certificate verification result.",
    valid: "This certificate is valid",
    validBody: "MYHRCRAFT issued this certificate and has not withdrawn it.",
    revoked: "This certificate has been revoked",
    revokedBody: "MYHRCRAFT issued this certificate and later withdrew it. It should not be relied on.",
    missing: "We could not find this certificate",
    missingBody: "Check the ID for mistyped characters and try again. If it still fails, this ID was not issued by MYHRCRAFT.",
    holder: "Holder",
    course: "Certificate",
    grade: "Grade",
    issued: "Issued on",
    id: "Certificate ID",
    competencies: "Competencies assessed",
    primary: "Get certified yourself",
    secondary: "Hire certified HR talent",
  },
  bn: {
    title: "সনদ যাচাই",
    desc: "MYHRCRAFT সনদ যাচাইয়ের ফল।",
    valid: "এই সনদটি বৈধ",
    validBody: "MYHRCRAFT এই সনদ ইস্যু করেছে এবং প্রত্যাহার করেনি।",
    revoked: "এই সনদটি প্রত্যাহার করা হয়েছে",
    revokedBody: "MYHRCRAFT এই সনদ ইস্যু করেছিল এবং পরে প্রত্যাহার করেছে। এর ওপর নির্ভর করা উচিত নয়।",
    missing: "এই সনদটি পাওয়া যায়নি",
    missingBody: "আইডিতে টাইপের ভুল আছে কি না দেখে আবার চেষ্টা করুন। তারপরও না মিললে এই আইডি MYHRCRAFT ইস্যু করেনি।",
    holder: "সনদধারী",
    course: "সনদ",
    grade: "গ্রেড",
    issued: "ইস্যুর তারিখ",
    id: "সনদ আইডি",
    competencies: "মূল্যায়িত দক্ষতা",
    primary: "নিজে সনদ অর্জন করুন",
    secondary: "সনদপ্রাপ্ত HR কর্মী নিয়োগ দিন",
  },
};

// Noindex per the SEO plan: this page shows a learner's name, so search engines must not list it.
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { code } = await params;
  return pageMeta({ locale, path: `/verify/${code}`, title: COPY[locale].title, description: COPY[locale].desc, noindex: true });
}

export default async function CertificateResult({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { code } = await params;
  const c = COPY[locale];
  const certificate = await db.certificate.findUnique({ where: { code: decodeURIComponent(code).toUpperCase() } });

  if (!certificate) {
    return (
      <div className="wrap section narrow">
        <p className="flex items-center gap-3 text-warn"><WarningCircle size={32} aria-hidden /></p>
        <h1 className="mt-2 text-3xl md:text-4xl">{c.missing}</h1>
        <p className="lede mt-3">{c.missingBody}</p>
        <div className="mt-8"><VerifyForm locale={locale} defaultValue={decodeURIComponent(code)} /></div>
      </div>
    );
  }

  const revoked = Boolean(certificate.revokedAt);
  return (
    <div className="wrap section narrow">
      <div className={`rounded-card border p-6 md:p-8 ${revoked ? "border-warn bg-warn-soft" : "border-accent bg-accent-soft"}`}>
        {revoked ? <ShieldWarning size={36} className="text-warn" aria-hidden /> : <SealCheck size={36} className="text-accent" aria-hidden />}
        <h1 className="mt-2 text-3xl md:text-4xl">{revoked ? c.revoked : c.valid}</h1>
        <p className="mt-2">{revoked ? c.revokedBody : c.validBody}</p>
      </div>

      <dl className="mt-8 grid gap-6 sm:grid-cols-2">
        <div><dt className="text-sm text-muted">{c.holder}</dt><dd className="text-xl">{certificate.holderName}</dd></div>
        <div><dt className="text-sm text-muted">{c.course}</dt><dd className="text-xl">{certificate.title}</dd></div>
        <div><dt className="text-sm text-muted">{c.issued}</dt><dd className="font-medium">{formatDate(locale, certificate.issuedAt)}</dd></div>
        <div><dt className="text-sm text-muted">{c.id}</dt><dd className="font-medium">{certificate.code}</dd></div>
        {certificate.grade && <div><dt className="text-sm text-muted">{c.grade}</dt><dd className="font-medium">{certificate.grade}</dd></div>}
      </dl>

      {certificate.competencies.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold">{c.competencies}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {certificate.competencies.map((competency) => <li key={competency} className="tag">{competency}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-10">
        <CtaPair
          locale={locale}
          primary={{ href: "/certification-exam", label: c.primary, id: "verify_result_get_certified" }}
          secondary={{ href: "/contact", label: c.secondary, id: "verify_result_hire" }}
        />
      </div>
    </div>
  );
}
