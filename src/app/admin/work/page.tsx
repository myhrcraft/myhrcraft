import { moderateReviewAction, reviewAssignmentAction, reviewChipAction, scoreCapstoneAction } from "@/actions/admin";
import { Empty, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { capstonePercent, CAPSTONE_DAY, CAPSTONE_RUBRIC } from "@/lib/challenge-logic";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { limitedToOwn, requirePermission } from "@/lib/session";

export const metadata = { title: "Review work" };

const STATUS_OPTIONS = [
  { value: "APPROVED", label: "Approve" },
  { value: "CHANGES", label: "Ask for changes" },
];

function Submission({ answer, fileKey }: { answer: string | null; fileKey: string | null }) {
  return (
    <>
      {answer && <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap bg-sunken p-3 text-[0.9375rem]">{answer}</p>}
      {fileKey && <a href={`/api/files/${fileKey}`} className="link mt-2 inline-block text-sm">Download the attached file</a>}
    </>
  );
}

export default async function ReviewWork() {
  const user = await requirePermission(["work.grade", "challenge.assess", "reviews.moderate"]);
  const assess = can(user.role, "challenge.assess");
  const grade = can(user.role, "work.grade");
  const moderate = can(user.role, "reviews.moderate");
  const [capstones, chips, assignments, reviews] = await Promise.all([
    db.chipProgress.findMany({
      where: { day: CAPSTONE_DAY },
      orderBy: { submittedAt: "asc" },
      include: { scores: { include: { assessor: { select: { name: true } } } }, enrollment: { include: { user: { select: { name: true } } } } },
    }),
    db.chipProgress.findMany({
      where: { status: "SUBMITTED", day: { not: CAPSTONE_DAY } },
      orderBy: { submittedAt: "asc" },
      take: 50,
      include: { enrollment: { include: { user: { select: { name: true } } } } },
    }),
    db.assignmentSubmission.findMany({
      // Trainers grade only the courses they teach.
      where: { status: "SUBMITTED", ...(limitedToOwn(user, "work.grade") ? { lesson: { module: { course: { trainerId: user.id } } } } : {}) },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: { user: { select: { name: true } }, lesson: { select: { titleEn: true } } },
    }),
    db.review.findMany({ where: { published: false }, include: { user: { select: { name: true } }, course: { select: { titleEn: true } } } }),
  ]);
  const openCapstones = capstones.filter((chip) => capstonePercent(chip.scores) === null);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Review work" />

      {assess && <Panel title={`Capstones to grade (${openCapstones.length})`}>
        <p className="mb-3 text-sm text-muted">Each capstone needs two different assessors. Their scores average into the final result.</p>
        {openCapstones.length === 0 ? <p className="text-muted">Nothing to grade.</p> : (
          <ul className="space-y-5">
            {openCapstones.map((chip) => {
              const mine = chip.scores.find((score) => score.assessorId === user.id);
              return (
                <li key={chip.id} className="border border-line p-4">
                  <p className="font-semibold">{chip.enrollment.user.name}</p>
                  <p className="text-sm text-muted">Submitted {formatDate("en", chip.submittedAt, true)}. Scored by: {chip.scores.map((score) => score.assessor.name).join(", ") || "nobody yet"}</p>
                  <Submission answer={chip.answer} fileKey={chip.fileKey} />
                  <form action={scoreCapstoneAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="chipId" value={chip.id} />
                    {CAPSTONE_RUBRIC.map((item) => (
                      <TextField
                        key={item.key}
                        id={`${chip.id}-${item.key}`}
                        name={item.key}
                        type="number"
                        min={0}
                        max={item.max}
                        required
                        label={`${item.en} (out of ${item.max})`}
                        defaultValue={(mine?.rubric as Record<string, number> | undefined)?.[item.key]}
                      />
                    ))}
                    <div className="sm:col-span-2"><TextField id={`${chip.id}-comment`} name="comment" label="Comment" defaultValue={mine?.comment ?? ""} /></div>
                    <SubmitButton className="btn btn-primary btn-sm justify-self-start">{mine ? "Update my score" : "Save my score"}</SubmitButton>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>}

      {assess && <Panel title={`30-day tasks (${chips.length})`}>
        {chips.length === 0 ? <p className="text-muted">Nothing waiting.</p> : (
          <ul className="space-y-4">
            {chips.map((chip) => (
              <li key={chip.id} className="border border-line p-4">
                <p className="font-semibold">{chip.enrollment.user.name}, Day {chip.day}</p>
                <Submission answer={chip.answer} fileKey={chip.fileKey} />
                <form action={reviewChipAction} className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                  <input type="hidden" name="id" value={chip.id} />
                  <SelectField id={`${chip.id}-status`} name="status" label="Decision" options={STATUS_OPTIONS} />
                  <TextField id={`${chip.id}-feedback`} name="feedback" label="Feedback" />
                  <SubmitButton className="btn btn-secondary">Save</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>}

      {grade && <Panel title={`Course assignments (${assignments.length})`}>
        {assignments.length === 0 ? <p className="text-muted">Nothing waiting.</p> : (
          <ul className="space-y-4">
            {assignments.map((item) => (
              <li key={item.id} className="border border-line p-4">
                <p className="font-semibold">{item.user.name}, {item.lesson.titleEn}</p>
                <Submission answer={item.answer} fileKey={item.fileKey} />
                <form action={reviewAssignmentAction} className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                  <input type="hidden" name="id" value={item.id} />
                  <SelectField id={`${item.id}-status`} name="status" label="Decision" options={STATUS_OPTIONS} />
                  <TextField id={`${item.id}-feedback`} name="feedback" label="Feedback" />
                  <SubmitButton className="btn btn-secondary">Save</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>}

      {moderate && <Panel title={`Course reviews to approve (${reviews.length})`}>
        {reviews.length === 0 ? <Empty>Nothing waiting.</Empty> : (
          <ul className="divide-y divide-line">
            {reviews.map((review) => (
              <li key={review.id} className="py-3">
                <p className="font-semibold">{"★".repeat(review.rating)} {review.course.titleEn}</p>
                <p className="mt-1">{review.body}</p>
                <p className="text-sm text-muted">{review.user.name}</p>
                <form action={moderateReviewAction} className="mt-2 flex gap-2">
                  <input type="hidden" name="id" value={review.id} />
                  <button name="decision" value="approve" className="btn btn-primary btn-sm">Publish</button>
                  <button name="decision" value="delete" className="btn btn-secondary btn-sm">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>}
    </div>
  );
}
