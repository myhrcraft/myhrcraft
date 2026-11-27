import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { limitedToOwn, requirePermission } from "@/lib/session";

export const metadata = { title: "Batches" };

export default async function BatchesPage() {
  const me = await requirePermission("batches.view");
  const batches = await db.batch.findMany({
    // Trainers see only the batches they teach.
    where: limitedToOwn(me, "batches.view") ? { trainerId: me.id } : {},
    orderBy: { startsAt: "desc" },
    include: { _count: { select: { registrations: { where: { status: "CONFIRMED" } } } } },
  });
  return (
    <div className="max-w-5xl">
      <PageHeader title="Offline batches" action={can(me.role, "batches.manage") ? <Link href="/admin/batches/new" className="btn btn-primary btn-sm">New batch</Link> : undefined} />
      {batches.length === 0 ? <Empty>No batches yet.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>Batch</th><th>Starts</th><th>Fee</th><th>Confirmed</th><th>Status</th></tr></thead>
            <tbody>
              {batches.map((batch) => (
                <tr key={batch.id}>
                  <td><Link href={`/admin/batches/${batch.id}`} className="link">{batch.titleEn}</Link></td>
                  <td className="whitespace-nowrap">{formatDate("en", batch.startsAt)}</td>
                  <td>{formatBdt("en", batch.priceBdt)}</td>
                  <td className="tabular-nums">{batch._count.registrations} / {batch.seats}</td>
                  <td><span className={`tag ${batch.published ? "tag-accent" : ""}`}>{batch.published ? "Published" : "Draft"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
