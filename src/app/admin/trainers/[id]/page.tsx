import Link from "next/link";
import { notFound } from "next/navigation";
import { addTrainerAssignmentAction, deleteTrainerAssignmentAction, toggleTrainerFeePaidAction, updateUserAction } from "@/actions/admin";
import { Empty, PageHeader, Panel, StatTile } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { trainerFees } from "@/lib/project-logic";
import { requirePermission } from "@/lib/session";

export default async function TrainerDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("trainers.manage");
  const { id } = await params;
  const [trainer, batches] = await Promise.all([
    db.user.findFirst({
      where: { id, role: "TRAINER" },
      include: {
        coursesTaught: { select: { id: true, titleEn: true } },
        batchesTaught: { select: { id: true, titleEn: true, startsAt: true } },
        trainerAssignments: { orderBy: { sessionAt: "desc" }, include: { batch: { select: { id: true, titleEn: true } } } },
      },
    }),
    db.batch.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, titleEn: true } }),
  ]);
  if (!trainer) notFound();
  const fees = trainerFees(trainer.trainerAssignments);

  return (
    <div className="max-w-5xl">
      <PageHeader title={trainer.name} back={{ href: "/admin/trainers", label: "Trainer pool" }} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile label="Sessions assigned" value={trainer.trainerAssignments.length} />
          <StatTile label="Teaching" value={trainer.coursesTaught.length + trainer.batchesTaught.length} />
          <StatTile label="Fees owed" value={formatBdt("en", fees.owed)} />
          <StatTile label="Fees paid" value={formatBdt("en", fees.paid)} />
        </dl>

        <Panel title="Sessions and fees">
          {trainer.trainerAssignments.length === 0 ? <Empty>No sessions assigned yet.</Empty> : (
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Session</th><th>When</th><th className="text-end">Fee</th><th>Payment</th><th><span className="sr-only">Remove</span></th></tr></thead>
                <tbody>
                  {trainer.trainerAssignments.map((row) => (
                    <tr key={row.id}>
                      <td>
                        {row.title}
                        {row.batch && <Link href={`/admin/batches/${row.batch.id}`} className="link block text-sm">{row.batch.titleEn}</Link>}
                        {row.notes && <span className="block text-sm text-muted">{row.notes}</span>}
                      </td>
                      <td>{formatDate("en", row.sessionAt, true)}</td>
                      <td className="text-end tabular-nums">{formatBdt("en", row.feeBdt)}</td>
                      <td>
                        <form action={toggleTrainerFeePaidAction} className="flex flex-wrap items-center gap-2">
                          <input type="hidden" name="id" value={row.id} />
                          {row.paidAt ? <span className="tag tag-accent">Paid {formatDate("en", row.paidAt)}</span> : <span className="tag tag-warn">Owed</span>}
                          <SubmitButton className="btn btn-secondary btn-sm">{row.paidAt ? "Undo" : "Mark paid"}</SubmitButton>
                        </form>
                      </td>
                      <td>
                        <form action={deleteTrainerAssignmentAction}>
                          <input type="hidden" name="id" value={row.id} />
                          <SubmitButton className="cursor-pointer text-sm text-warn underline">Remove</SubmitButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form action={addTrainerAssignmentAction} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1.5fr_1fr_auto] lg:items-end">
            <input type="hidden" name="trainerId" value={trainer.id} />
            <TextField id="session-title" name="title" label="New session" required />
            <SelectField id="session-batch" name="batchId" label="Batch" placeholder="No batch" options={batches.map((batch) => ({ value: batch.id, label: batch.titleEn }))} />
            <TextField id="session-at" name="sessionAt" type="datetime-local" label="When" required />
            <TextField id="session-fee" name="feeBdt" type="number" min={0} label="Fee (BDT)" defaultValue={0} />
            <SubmitButton className="btn btn-secondary justify-self-start">Assign</SubmitButton>
          </form>
        </Panel>

        <Panel title="Teaching">
          {trainer.coursesTaught.length + trainer.batchesTaught.length === 0 ? <p className="text-muted">Not linked to a course or batch yet. Choose the trainer on the course or batch page.</p> : (
            <ul className="divide-y divide-line">
              {trainer.coursesTaught.map((course) => (
                <li key={course.id} className="flex flex-wrap justify-between gap-3 py-2">
                  <Link href={`/admin/courses/${course.id}`} className="link">{course.titleEn}</Link>
                  <span className="text-sm text-muted">Online course</span>
                </li>
              ))}
              {trainer.batchesTaught.map((batch) => (
                <li key={batch.id} className="flex flex-wrap justify-between gap-3 py-2">
                  <Link href={`/admin/batches/${batch.id}`} className="link">{batch.titleEn}</Link>
                  <span className="text-sm text-muted">Batch, {formatDate("en", batch.startsAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Profile">
          <p className="mb-4 text-sm text-muted">{trainer.email}. This appears on course pages and the trainer&apos;s public profile.</p>
          <form action={updateUserAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={trainer.id} />
            <SelectField name="role" label="Role" defaultValue={trainer.role} options={[{ value: "TRAINER", label: "Trainer" }, { value: "LEARNER", label: "Learner (removes staff access)" }, { value: "ADMIN", label: "Admin" }]} />
            <TextField name="handle" label="Profile address" defaultValue={trainer.handle ?? ""} />
            <TextField name="titleEn" label="Title and credentials (English)" defaultValue={trainer.titleEn ?? ""} />
            <TextField name="titleBn" label="Title and credentials (Bangla)" defaultValue={trainer.titleBn ?? ""} />
            <TextArea name="bioEn" label="Short bio (English)" defaultValue={trainer.bioEn ?? ""} />
            <TextArea name="bioBn" label="Short bio (Bangla)" defaultValue={trainer.bioBn ?? ""} />
            <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save profile</SubmitButton>
          </form>
        </Panel>
      </div>
    </div>
  );
}
