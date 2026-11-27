import Link from "next/link";
import { Empty, PageHeader, StatTile } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt, formatDate, formatNumber } from "@/lib/i18n";
import { trainerFees } from "@/lib/project-logic";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Trainer pool" };

export default async function TrainersPage() {
  await requirePermission("trainers.manage");
  const now = new Date();
  const trainers = await db.user.findMany({
    where: { role: "TRAINER" },
    orderBy: { name: "asc" },
    include: {
      trainerAssignments: { select: { feeBdt: true, paidAt: true, sessionAt: true } },
      _count: { select: { coursesTaught: true, batchesTaught: true } },
    },
  });
  const rows = trainers.map((trainer) => ({
    ...trainer,
    fees: trainerFees(trainer.trainerAssignments),
    next: trainer.trainerAssignments.map((row) => row.sessionAt).filter((date) => date >= now).sort((a, b) => a.getTime() - b.getTime())[0],
  }));
  const owed = rows.reduce((sum, row) => sum + row.fees.owed, 0);
  const paid = rows.reduce((sum, row) => sum + row.fees.paid, 0);
  const upcoming = trainers.flatMap((trainer) => trainer.trainerAssignments).filter((row) => row.sessionAt >= now).length;

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Trainer pool" />
      <p className="max-w-[65ch] text-sm text-muted">
        To add a trainer, ask them to create an account, then change their role under <Link href="/admin/users" className="link">People</Link>.
      </p>
      {rows.length === 0 ? <Empty>No trainers yet.</Empty> : (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Trainers" value={formatNumber("en", rows.length)} />
            <StatTile label="Upcoming sessions" value={formatNumber("en", upcoming)} />
            <StatTile label="Fees owed" value={formatBdt("en", owed)} />
            <StatTile label="Fees paid" value={formatBdt("en", paid)} />
          </dl>
          <div className="card table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trainer</th>
                  <th className="text-end">Courses</th>
                  <th className="text-end">Batches</th>
                  <th>Next session</th>
                  <th className="text-end">Fees owed</th>
                  <th className="text-end">Fees paid</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((trainer) => (
                  <tr key={trainer.id}>
                    <td>
                      <Link href={`/admin/trainers/${trainer.id}`} className="link">{trainer.name}</Link>
                      <span className="block text-sm text-muted">{trainer.titleEn ?? trainer.email}</span>
                    </td>
                    <td className="text-end tabular-nums">{trainer._count.coursesTaught}</td>
                    <td className="text-end tabular-nums">{trainer._count.batchesTaught}</td>
                    <td>{trainer.next ? formatDate("en", trainer.next, true) : <span className="text-muted">None booked</span>}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", trainer.fees.owed)}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", trainer.fees.paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
