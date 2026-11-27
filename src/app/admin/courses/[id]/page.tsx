import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteLessonAction, saveCourseAction, saveModuleAction } from "@/actions/admin";
import { CheckboxField, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { canEditCourseContent, canViewCourse } from "@/lib/access";
import { can } from "@/lib/rbac";
import { ensureOrNotFound, requirePermission } from "@/lib/session";

type Faq = { qEn: string; aEn: string; qBn: string; aBn: string };

export default async function CourseEditor({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission("courses.view");
  const { id } = await params;
  const isNew = id === "new";
  ensureOrNotFound(isNew ? can(me.role, "courses.create") : await canViewCourse(me, id));
  const canEditRecord = can(me.role, "courses.create");
  const canEditContent = !isNew && (await canEditCourseContent(me, id));
  const canDeleteLessons = can(me.role, "courses.content.any");
  const [course, trainers] = await Promise.all([
    isNew ? null : db.course.findUnique({ where: { id }, include: { modules: { orderBy: { sort: "asc" }, include: { lessons: { orderBy: { sort: "asc" } } } } } }),
    db.user.findMany({ where: { role: { in: ["ADMIN", "TRAINER"] } }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !course) notFound();
  const faq = ((course?.faq as Faq[] | null) ?? []).map((item) => [item.qEn, item.aEn, item.qBn, item.aBn].join(" | ")).join("\n");
  return (
    <div className="max-w-5xl">
      <PageHeader title={course?.titleEn ?? "New course"} back={{ href: "/admin/courses", label: "Courses" }} />
      <div className="grid gap-5">
        {course && (
          <Panel title="Curriculum">
            <div className="space-y-5">
              {course.modules.map((module) => (
                <div key={module.id} className="border border-line p-3">
                  {canEditContent ? <form action={saveModuleAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={module.id} />
                    <input type="hidden" name="courseId" value={course.id} />
                    <div className="min-w-48 flex-1"><TextField id={`m-en-${module.id}`} name="titleEn" label="Module (English)" defaultValue={module.titleEn} required /></div>
                    <div className="min-w-48 flex-1"><TextField id={`m-bn-${module.id}`} name="titleBn" label="Module (Bangla)" defaultValue={module.titleBn} /></div>
                    <div className="w-20"><TextField id={`m-sort-${module.id}`} name="sort" type="number" label="Order" defaultValue={module.sort} /></div>
                    <SubmitButton className="btn btn-secondary btn-sm">Save</SubmitButton>
                  </form> : <h3 className="font-semibold">{module.titleEn}</h3>}
                  <ul className="mt-3 divide-y divide-line">
                    {module.lessons.map((lesson) => (
                      <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        {canEditContent ? <Link href={`/admin/courses/${course.id}/lessons/${lesson.id}`} className="link">{lesson.titleEn}</Link> : <span>{lesson.titleEn}</span>}
                        <span className="flex items-center gap-2">
                          <span className="tag">{lesson.kind}</span>
                          {lesson.isPreview && <span className="tag tag-accent">Preview</span>}
                          {canDeleteLessons && <form action={deleteLessonAction}>
                            <input type="hidden" name="id" value={lesson.id} />
                            <input type="hidden" name="courseId" value={course.id} />
                            <button type="submit" className="text-sm text-warn underline">Delete</button>
                          </form>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {canEditContent && <Link href={`/admin/courses/${course.id}/lessons/new?module=${module.id}`} className="btn btn-secondary btn-sm mt-2">Add lesson</Link>}
                </div>
              ))}
              {canEditContent && <form action={saveModuleAction} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <input type="hidden" name="id" value="" />
                <input type="hidden" name="courseId" value={course.id} />
                <div className="min-w-48 flex-1"><TextField id="new-module-en" name="titleEn" label="New module (English)" required /></div>
                <div className="min-w-48 flex-1"><TextField id="new-module-bn" name="titleBn" label="New module (Bangla)" /></div>
                <div className="w-20"><TextField id="new-module-sort" name="sort" type="number" label="Order" defaultValue={course.modules.length + 1} /></div>
                <SubmitButton className="btn btn-primary btn-sm">Add module</SubmitButton>
              </form>}
            </div>
          </Panel>
        )}
        {canEditRecord && <Panel title="Course page">
          <form action={saveCourseAction} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="id" value={course?.id ?? ""} />
            <TextField name="titleEn" label="Title (English)" required defaultValue={course?.titleEn} />
            <TextField name="titleBn" label="Title (Bangla)" defaultValue={course?.titleBn} />
            <TextField name="slug" label="URL slug (blank = from title)" defaultValue={course?.slug} />
            <SelectField name="trainerId" label="Trainer" placeholder="" defaultValue={course?.trainerId ?? ""} options={trainers.map((person) => ({ value: person.id, label: person.name }))} />
            <TextArea name="summaryEn" label="Summary (English)" rows={3} required defaultValue={course?.summaryEn} />
            <TextArea name="summaryBn" label="Summary (Bangla)" rows={3} defaultValue={course?.summaryBn} />
            <TextArea name="descriptionEn" label="Description, Markdown (English)" rows={6} defaultValue={course?.descriptionEn} />
            <TextArea name="descriptionBn" label="Description, Markdown (Bangla)" rows={6} defaultValue={course?.descriptionBn} />
            <TextArea name="outcomesEn" label="Outcomes, one per line (English)" defaultValue={course?.outcomesEn.join("\n")} />
            <TextArea name="outcomesBn" label="Outcomes, one per line (Bangla)" defaultValue={course?.outcomesBn.join("\n")} />
            <div className="md:col-span-2"><TextArea name="faq" label="FAQ, one per line: question | answer | Bangla question | Bangla answer" defaultValue={faq} /></div>
            <TextField name="priceBdt" type="number" min={0} label="Fee (BDT)" required defaultValue={course?.priceBdt} />
            <TextField name="hours" type="number" min={0} label="Total hours" defaultValue={course?.hours ?? 0} />
            <TextField name="level" label="Level" defaultValue={course?.level ?? "Beginner"} />
            <TextField name="sort" type="number" label="Order in the catalogue" defaultValue={course?.sort ?? 0} />
            <TextField name="coverUrl" type="url" label="Cover image URL" defaultValue={course?.coverUrl ?? ""} />
            <CheckboxField name="published" label="Published" defaultChecked={course?.published} />
            <div className="md:col-span-2"><SubmitButton className="btn btn-primary btn-sm">Save course</SubmitButton></div>
          </form>
        </Panel>}
      </div>
    </div>
  );
}
