import { notFound } from "next/navigation";
import { saveBatchAction, setAttendanceAction } from "@/actions/admin";
import { CheckboxField, dhakaInput, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { canUseBatch } from "@/lib/access";
import { can } from "@/lib/rbac";
import { ensureOrNotFound, requirePermission } from "@/lib/session";

export default async function BatchDetail({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission("batches.view");
  const { id } = await params;
  const isNew = id === "new";
  ensureOrNotFound(isNew ? can(me.role, "batches.manage") : await canUseBatch(me, "batches.view", id));
  const canManage = can(me.role, "batches.manage");
  const canMark = !isNew && (await canUseBatch(me, "batches.attendance", id));
  const [batch, trainers] = await Promise.all([
    isNew ? null : db.batch.findUnique({ where: { id }, include: { registrations: { orderBy: { createdAt: "desc" } } } }),
    db.user.findMany({ where: { role: { in: ["ADMIN", "TRAINER"] } }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !batch) notFound();
  const confirmed = batch?.registrations.filter((row) => row.status === "CONFIRMED") ?? [];
  return (
    <div className="max-w-5xl">
      <PageHeader title={batch?.titleEn ?? "New batch"} back={{ href: "/admin/batches", label: "Batches" }} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        {batch && (
          <Panel title={`Learners (${confirmed.length} confirmed of ${batch.seats} seats)`}>
            <p className="mb-3 text-sm text-muted">Scan a QR ticket with any phone camera to check someone in, or tick attendance here.</p>
            {batch.registrations.length === 0 ? <p className="text-muted">No registrations yet.</p> : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Contact</th><th>Status</th><th>Attendance and grade</th></tr></thead>
                  <tbody>
                    {batch.registrations.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name}<span className="block text-muted">{row.company}</span></td>
                        <td>{row.phone}<span className="block text-muted">{row.email}</span></td>
                        <td><span className={`tag ${row.status === "CONFIRMED" ? "tag-accent" : ""}`}>{row.status}</span></td>
                        <td>
                          {canMark && row.status === "CONFIRMED" && (
                            <form action={setAttendanceAction} className="flex flex-wrap items-center gap-2">
                              <input type="hidden" name="id" value={row.id} />
                              <input type="hidden" name="batchId" value={batch.id} />
                              <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="attended" defaultChecked={Boolean(row.attendedAt)} /> Attended</label>
                              <label className="sr-only" htmlFor={`grade-${row.id}`}>Grade</label>
                              <input id={`grade-${row.id}`} name="grade" defaultValue={row.grade ?? ""} placeholder="Grade" className="input min-h-9 w-24 py-1 text-sm" />
                              <button type="submit" className="btn btn-secondary btn-sm min-h-9">Save</button>
                              {row.attendedAt && <span className="text-xs text-muted">{formatDate("en", row.attendedAt, true)}</span>}
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        )}
        {canManage && <Panel title="Batch details">
          <form action={saveBatchAction} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="id" value={batch?.id ?? ""} />
            <TextField name="titleEn" label="Title (English)" required defaultValue={batch?.titleEn} />
            <TextField name="titleBn" label="Title (Bangla)" defaultValue={batch?.titleBn} />
            <TextField name="slug" label="URL slug (blank = from title)" defaultValue={batch?.slug} />
            <SelectField name="trainerId" label="Trainer" placeholder="" defaultValue={batch?.trainerId ?? ""} options={trainers.map((person) => ({ value: person.id, label: person.name }))} />
            <TextArea name="summaryEn" label="Summary (English)" rows={2} required defaultValue={batch?.summaryEn} />
            <TextArea name="summaryBn" label="Summary (Bangla)" rows={2} defaultValue={batch?.summaryBn} />
            <TextArea name="descriptionEn" label="Description, Markdown (English)" rows={6} defaultValue={batch?.descriptionEn} />
            <TextArea name="descriptionBn" label="Description, Markdown (Bangla)" rows={6} defaultValue={batch?.descriptionBn} />
            <TextField name="startsAt" type="datetime-local" label="Starts (Bangladesh time)" required defaultValue={dhakaInput(batch?.startsAt)} />
            <TextField name="endsAt" type="datetime-local" label="Ends (Bangladesh time)" required defaultValue={dhakaInput(batch?.endsAt)} />
            <TextField name="scheduleEn" label="Schedule (English)" placeholder="Fridays, 10am-4pm" defaultValue={batch?.scheduleEn} />
            <TextField name="scheduleBn" label="Schedule (Bangla)" defaultValue={batch?.scheduleBn} />
            <TextField name="venueEn" label="Venue (English)" defaultValue={batch?.venueEn} />
            <TextField name="venueBn" label="Venue (Bangla)" defaultValue={batch?.venueBn} />
            <TextField name="venueAddress" label="Venue address" defaultValue={batch?.venueAddress} />
            <TextField name="seats" type="number" min={1} label="Seats" required defaultValue={batch?.seats ?? 20} />
            <TextField name="priceBdt" type="number" min={0} label="Fee (BDT)" required defaultValue={batch?.priceBdt} />
            <TextField name="earlyBirdBdt" type="number" min={0} label="Early-bird fee (BDT)" defaultValue={batch?.earlyBirdBdt ?? ""} />
            <TextField name="earlyBirdUntil" type="datetime-local" label="Early-bird ends" defaultValue={dhakaInput(batch?.earlyBirdUntil)} />
            <TextField name="brochureUrl" type="url" label="Brochure URL" defaultValue={batch?.brochureUrl ?? ""} />
            <CheckboxField name="published" label="Published" defaultChecked={batch?.published} />
            <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save batch</SubmitButton></div>
          </form>
        </Panel>}
      </div>
    </div>
  );
}
