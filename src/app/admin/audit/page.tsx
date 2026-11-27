import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

const PAGE = 100;

/** Readable names for the actions recorded in src/actions/admin.ts. */
const LABELS: Record<string, string> = {
  "user.role": "Changed a role",
  "payment.confirm": "Confirmed a payment",
  "refund.approve": "Approved a refund",
  "refund.reject": "Declined a refund",
  "certificate.issue_manual": "Issued a certificate by hand",
  "certificate.revoke": "Revoked a certificate",
  "certificate.reissue": "Reissued a certificate",
  "coupon.create": "Created a coupon",
  "coupon.enable": "Turned a coupon on",
  "coupon.disable": "Turned a coupon off",
  "settings.save": "Changed site settings",
  "plan.save": "Saved an SME plan",
  "course.create": "Created a course",
  "course.update": "Updated a course",
  "lesson.delete": "Deleted a lesson",
  "trainer_fee.paid": "Marked a trainer fee paid",
  "trainer_fee.unpaid": "Marked a trainer fee unpaid",
  "trainer_fee.delete": "Removed a trainer session",
};

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  await requirePermission("audit.view");
  const { action } = await searchParams;
  const filter = action && action in LABELS ? action : undefined;
  const rows = await db.auditLog.findMany({
    where: filter ? { action: filter } : {},
    orderBy: { createdAt: "desc" },
    take: PAGE,
    include: { actor: { select: { name: true, email: true } } },
  });
  return (
    <div className="max-w-6xl space-y-5">
      <PageHeader title="Audit log" />
      <p className="text-sm text-muted">
        Sensitive staff actions, newest first. Entries cannot be edited or deleted from the portal. {rows.length === PAGE ? `Showing the latest ${PAGE}.` : ""}
      </p>
      <nav aria-label="Filter the audit log" className="flex flex-wrap gap-2">
        <Link href="/admin/audit" aria-current={!filter ? "page" : undefined} className={`chip ${!filter ? "chip-on" : ""}`}>Everything</Link>
        {["user.role", "payment.confirm", "refund.approve", "certificate.revoke", "settings.save", "trainer_fee.paid"].map((key) => (
          <Link key={key} href={`/admin/audit?action=${key}`} aria-current={filter === key ? "page" : undefined} className={`chip ${filter === key ? "chip-on" : ""}`}>{LABELS[key]}</Link>
        ))}
      </nav>
      {rows.length === 0 ? <Empty>Nothing recorded yet.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Record</th><th>Details</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap">{formatDate("en", row.createdAt, true)}</td>
                  <td>{row.actor ? <>{row.actor.name}<span className="block text-muted">{row.actor.email}</span></> : <span className="text-muted">Deleted account</span>}</td>
                  <td>{LABELS[row.action] ?? row.action}</td>
                  <td>{row.targetType ? <code className="text-sm">{row.targetType} {row.targetId}</code> : <span className="text-muted">None</span>}</td>
                  <td><code className="block max-w-sm whitespace-pre-wrap break-words text-sm">{row.detail ? JSON.stringify(row.detail) : ""}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
