import { createExamSessionAction, saveExamAction } from "@/actions/admin";
import { CheckboxField, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Exams" };

export default async function ExamsAdmin() {
  const me = await requirePermission("exams.view");
  const canManage = can(me.role, "exams.manage");
  const [exams, bankSize] = await Promise.all([
    db.exam.findMany({
      orderBy: { isChallengeFinal: "asc" },
      include: {
        sessions: { orderBy: { startsAt: "desc" }, take: 10, include: { _count: { select: { bookings: { where: { status: { in: ["CONFIRMED", "USED"] } } } } } } },
        attempts: { where: { tabSwitches: { gt: 2 } }, take: 10, orderBy: { startedAt: "desc" }, include: { user: { select: { name: true } } } },
      },
    }),
    db.question.count({ where: { status: "PUBLISHED", pool: { in: ["EXAM", "BOTH"] } } }),
  ]);
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Exams" />
      <p className="text-muted">The exam bank holds {bankSize} published questions.</p>
      {exams.map((exam) => (
        <Panel key={exam.id} title={exam.titleEn}>
          {bankSize < exam.questionCount && (
            <p role="alert" className="mb-3 bg-warn-soft p-3 font-medium">This exam needs {exam.questionCount} questions, but the bank has {bankSize}. Candidates cannot start it until more are published.</p>
          )}
          <details>
            <summary className="cursor-pointer font-semibold">Settings ({formatBdt("en", exam.priceBdt)}, {exam.questionCount} questions, {exam.durationMin} minutes, pass {exam.passPercent}%)</summary>
            {canManage && <form action={saveExamAction} className="mt-3 grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={exam.id} />
              <input type="hidden" name="slug" value={exam.slug} />
              <TextField id={`te-${exam.id}`} name="titleEn" label="Title (English)" defaultValue={exam.titleEn} required />
              <TextField id={`tb-${exam.id}`} name="titleBn" label="Title (Bangla)" defaultValue={exam.titleBn} />
              <TextArea id={`de-${exam.id}`} name="descriptionEn" label="Description, Markdown (English)" defaultValue={exam.descriptionEn} />
              <TextArea id={`db-${exam.id}`} name="descriptionBn" label="Description, Markdown (Bangla)" defaultValue={exam.descriptionBn} />
              <TextField id={`qc-${exam.id}`} name="questionCount" type="number" min={1} label="Questions" defaultValue={exam.questionCount} />
              <TextField id={`dm-${exam.id}`} name="durationMin" type="number" min={1} label="Minutes" defaultValue={exam.durationMin} />
              <TextField id={`pp-${exam.id}`} name="passPercent" type="number" min={1} max={100} label="Pass mark (%)" defaultValue={exam.passPercent} />
              <TextField id={`pb-${exam.id}`} name="priceBdt" type="number" min={0} label="Fee (BDT)" defaultValue={exam.priceBdt} />
              <TextField id={`ct-${exam.id}`} name="certificateTitle" label="Certificate title" defaultValue={exam.certificateTitle} required />
              <TextArea id={`cp-${exam.id}`} name="competencies" label="Competencies, one per line" defaultValue={exam.competencies.join("\n")} />
              <CheckboxField name="published" label="Published" defaultChecked={exam.published} />
              <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save exam</SubmitButton></div>
            </form>}
          </details>
          {!exam.isChallengeFinal && (
            <>
              <h3 className="mt-5 font-semibold">Scheduled slots</h3>
              {canManage && <form action={createExamSessionAction} className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                <input type="hidden" name="examId" value={exam.id} />
                <TextField id={`ss-${exam.id}`} name="startsAt" type="datetime-local" label="Opens" required />
                <TextField id={`se-${exam.id}`} name="endsAt" type="datetime-local" label="Closes" required />
                <SelectField id={`sm-${exam.id}`} name="mode" label="Mode" options={[{ value: "ONLINE", label: "Online" }, { value: "IN_CENTRE", label: "At a centre" }]} />
                <TextField id={`sv-${exam.id}`} name="venue" label="Venue" />
                <TextField id={`sc-${exam.id}`} name="seats" type="number" min={1} label="Seats" defaultValue={50} />
                <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Add slot</SubmitButton>
              </form>}
              <ul className="mt-3 divide-y divide-line">
                {exam.sessions.map((session) => (
                  <li key={session.id} className="flex flex-wrap justify-between gap-3 py-2 text-[0.9375rem]">
                    <span>{formatDate("en", session.startsAt, true)} to {formatDate("en", session.endsAt, true)}, {session.mode === "ONLINE" ? "online" : session.venue}</span>
                    <span className="tabular-nums text-muted">{session._count.bookings} / {session.seats} booked</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {exam.attempts.length > 0 && (
            <>
              <h3 className="mt-5 font-semibold">Integrity review: attempts with repeated tab switching</h3>
              <ul className="mt-2 divide-y divide-line">
                {exam.attempts.map((attempt) => (
                  <li key={attempt.id} className="flex flex-wrap justify-between gap-3 py-2 text-[0.9375rem]">
                    <span>{attempt.user.name}, {formatDate("en", attempt.startedAt, true)}</span>
                    <span className="tag tag-warn">{attempt.tabSwitches} tab switches, scored {attempt.percent ?? "-"}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      ))}
    </div>
  );
}
