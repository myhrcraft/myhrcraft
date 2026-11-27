import { DownloadSimple, LinkedinLogo, SealCheck } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { linkedInShareUrl } from "@/lib/certificates";
import { db } from "@/lib/db";
import { formatDate, resolveLocale } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

const COPY = {
  en: { title: "My certificates", none: "You have no certificates yet.", cta: "Get certified", id: "Certificate ID", issued: "Issued", grade: "Grade", download: "Download PDF", share: "Share on LinkedIn", verify: "Verification page", revoked: "Revoked" },
  bn: { title: "আমার সনদ", none: "আপনার এখনো কোনো সনদ নেই।", cta: "সনদ অর্জন করুন", id: "সনদ আইডি", issued: "ইস্যু", grade: "গ্রেড", download: "PDF ডাউনলোড করুন", share: "LinkedIn-এ শেয়ার করুন", verify: "যাচাই পেজ", revoked: "প্রত্যাহার করা হয়েছে" },
};

export default async function MyCertificatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/certificates`);
  const c = COPY[locale];
  const certificates = await db.certificate.findMany({ where: { userId: user.id }, orderBy: { issuedAt: "desc" } });
  return (
    <div className="max-w-3xl">
      <h1 className="section-title">{c.title}</h1>
      {certificates.length === 0 ? (
        <div className="card mt-6 p-6">
          <p className="text-muted">{c.none}</p>
          <Link href={`/${locale}/certification-exam`} className="btn btn-primary mt-4">{c.cta}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {certificates.map((certificate) => (
            <li key={certificate.id} className="card p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <SealCheck size={22} className={certificate.revokedAt ? "text-warn" : "text-accent"} aria-hidden /> {certificate.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {c.id}: {certificate.code}. {c.issued}: {formatDate(locale, certificate.issuedAt)}.
                {certificate.grade && ` ${c.grade}: ${certificate.grade}.`}
              </p>
              {certificate.revokedAt ? (
                <p className="tag tag-warn mt-3">{c.revoked}</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={`/api/certificates/${certificate.code}`} className="btn btn-primary btn-sm"><DownloadSimple size={16} aria-hidden /> {c.download}</a>
                  <a href={linkedInShareUrl(certificate)} target="_blank" rel="noopener" className="btn btn-secondary btn-sm" data-cta="certificate_linkedin"><LinkedinLogo size={16} aria-hidden /> {c.share}</a>
                  <Link href={`/${locale}/verify/${certificate.code}`} className="btn btn-secondary btn-sm">{c.verify}</Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
