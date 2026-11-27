import Link from "next/link";
import { issueManualCertificateAction, reissueCertificateAction, revokeCertificateAction } from "@/actions/admin";
import { Empty, PageHeader, Panel } from "@/components/admin-ui";
import { TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Certificates" };

export default async function CertificatesAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requirePermission("certificates.view");
  const canManage = can(me.role, "certificates.manage");
  const q = (await searchParams).q?.trim() ?? "";
  const certificates = await db.certificate.findMany({
    where: q ? { OR: [{ code: { contains: q, mode: "insensitive" } }, { holderName: { contains: q, mode: "insensitive" } }] } : {},
    orderBy: { issuedAt: "desc" },
    take: 100,
  });
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Certificates" />
      {canManage && <Panel title="Issue a certificate by hand">
        <p className="mb-3 text-sm text-muted">For classroom batches and other learners who did not take an online exam. Names must be in English letters.</p>
        <form action={issueManualCertificateAction} className="grid gap-3 md:grid-cols-2">
          <TextField name="holderName" label="Name on the certificate" required />
          <TextField name="email" type="email" label="Email the PDF to" />
          <TextField name="title" label="Certificate title" required />
          <TextField name="grade" label="Grade" />
          <div className="md:col-span-2"><TextArea name="competencies" label="Competencies, one per line" rows={3} /></div>
          <SubmitButton className="btn btn-primary btn-sm justify-self-start">Issue</SubmitButton>
        </form>
      </Panel>}
      <form className="flex flex-wrap gap-2" role="search">
        <label htmlFor="cert-q" className="sr-only">Search certificates</label>
        <input id="cert-q" name="q" defaultValue={q} placeholder="Search by ID or name" className="input max-w-sm" />
        <button type="submit" className="btn btn-secondary">Search</button>
      </form>
      {certificates.length === 0 ? <Empty>No certificates found.</Empty> : (
        <ul className="space-y-3">
          {certificates.map((certificate) => (
            <li key={certificate.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{certificate.holderName}</p>
                  <p className="text-sm text-muted">{certificate.title}, {formatDate("en", certificate.issuedAt)}{certificate.grade ? `, ${certificate.grade}` : ""}</p>
                  <p className="text-sm"><Link className="link" href={`/en/verify/${certificate.code}`}>{certificate.code}</Link></p>
                </div>
                {certificate.revokedAt ? (
                  <span className="tag tag-warn">Revoked: {certificate.revokeReason ?? "no reason given"}</span>
                ) : (
                  <a href={`/api/certificates/${certificate.code}`} className="btn btn-secondary btn-sm">PDF</a>
                )}
              </div>
              {canManage && !certificate.revokedAt && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-semibold text-muted">Revoke or reissue</summary>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <form action={revokeCertificateAction} className="grid gap-2">
                      <input type="hidden" name="id" value={certificate.id} />
                      <TextField id={`rv-${certificate.id}`} name="reason" label="Reason for revoking" required />
                      <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Revoke</SubmitButton>
                    </form>
                    <form action={reissueCertificateAction} className="grid gap-2">
                      <input type="hidden" name="id" value={certificate.id} />
                      <TextField id={`ri-${certificate.id}`} name="holderName" label="Corrected name" defaultValue={certificate.holderName} />
                      <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Reissue with a new ID</SubmitButton>
                    </form>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
