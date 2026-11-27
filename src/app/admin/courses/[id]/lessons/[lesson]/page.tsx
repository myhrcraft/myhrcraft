import { notFound } from "next/navigation";
import { saveLessonAction } from "@/actions/admin";
import { CheckboxField, dhakaInput, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { canEditCourseContent, lessonCourseId } from "@/lib/access";
import { ensureOrNotFound, requirePermission } from "@/lib/session";

const KINDS = ["VIDEO", "READING", "QUIZ", "ASSIGNMENT", "LIVE"];

export default async function LessonEditor({ params, searchParams }: { params: Promise<{ id: string; lesson: string }>; searchParams: Promise<{ module?: string }> }) {
  const me = await requirePermission(["courses.content.any", "courses.content.own"]);
  const { id, lesson: lessonId } = await params;
  const { module: moduleParam } = await searchParams;
  const isNew = lessonId === "new";
  // The course must be this user's to edit, and an existing lesson must belong to it.
  ensureOrNotFound(await canEditCourseContent(me, id));
  if (!isNew) ensureOrNotFound((await lessonCourseId(lessonId)) === id);
  const [course, lesson] = await Promise.all([
    db.course.findUnique({ where: { id }, include: { modules: { orderBy: { sort: "asc" } } } }),
    isNew ? null : db.lesson.findUnique({ where: { id: lessonId } }),
  ]);
  if (!course || (!isNew && !lesson)) notFound();
  const questionSlugs = lesson?.questionIds.length
    ? (await db.question.findMany({ where: { id: { in: lesson.questionIds } }, select: { slug: true } })).map((q) => q.slug).join("\n")
    : "";
  const resources = ((lesson?.resources as { name: string; url: string }[] | null) ?? []).map((item) => `${item.name} | ${item.url}`).join("\n");
  return (
    <div className="max-w-5xl">
      <PageHeader title={lesson?.titleEn ?? "New lesson"} back={{ href: `/admin/courses/${id}`, label: course.titleEn }} />
      <Panel>
        <form action={saveLessonAction} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={lesson?.id ?? ""} />
          <input type="hidden" name="courseId" value={id} />
          <TextField name="titleEn" label="Title (English)" required defaultValue={lesson?.titleEn} />
          <TextField name="titleBn" label="Title (Bangla)" defaultValue={lesson?.titleBn} />
          <SelectField name="moduleId" label="Module" defaultValue={lesson?.moduleId ?? moduleParam} options={course.modules.map((module) => ({ value: module.id, label: module.titleEn }))} />
          <SelectField name="kind" label="Lesson type" defaultValue={lesson?.kind ?? "VIDEO"} options={KINDS.map((value) => ({ value, label: value }))} />
          <div className="md:col-span-2">
            <TextField name="videoUrl" label="Video URL" hint="A YouTube or Vimeo link, or a direct video file on your CDN." defaultValue={lesson?.videoUrl ?? ""} />
          </div>
          <TextArea name="bodyEn" label="Lesson text, Markdown (English)" rows={8} defaultValue={lesson?.bodyEn} />
          <TextArea name="bodyBn" label="Lesson text, Markdown (Bangla)" rows={8} defaultValue={lesson?.bodyBn} />
          <TextField name="minutes" type="number" min={1} label="Minutes" defaultValue={lesson?.minutes ?? 10} />
          <TextField name="sort" type="number" label="Order" defaultValue={lesson?.sort ?? 0} />
          <TextField name="liveAt" type="datetime-local" label="Live class time (Bangladesh)" defaultValue={dhakaInput(lesson?.liveAt)} />
          <TextField name="liveUrl" type="url" label="Zoom or Meet link" defaultValue={lesson?.liveUrl ?? ""} />
          <TextArea name="resources" label="Resources, one per line: name | URL" defaultValue={resources} />
          <TextArea name="questionSlugs" label="Quiz questions, one slug per line" hint="Find slugs in the question bank." defaultValue={questionSlugs} />
          <TextField name="passPercent" type="number" min={0} max={100} label="Quiz pass mark (%)" defaultValue={lesson?.passPercent ?? 60} />
          <CheckboxField name="isPreview" label="Free preview lesson" defaultChecked={lesson?.isPreview} />
          <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save lesson</SubmitButton></div>
        </form>
      </Panel>
    </div>
  );
}
