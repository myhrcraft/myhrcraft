import { ArrowLeft, ArrowRight, CheckCircle, DownloadSimple, VideoCamera } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { completeLessonAction } from "@/actions/learning";
import { AssignmentForm } from "@/components/forms/assignment-form";
import { LessonQuizForm } from "@/components/forms/lesson-quiz-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { LessonBody } from "@/components/lesson-body";
import { db } from "@/lib/db";
import { formatDate, resolveLocale, tr } from "@/lib/i18n";
import type { QuestionOption } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { canPreviewCourse } from "@/lib/access";

const COPY = {
  en: { done: "Mark as complete", completed: "Completed", prev: "Previous", next: "Next", live: "Live class", join: "Join the class", notScheduled: "The trainer will share the date and link here.", resources: "Resources", feedback: "Trainer feedback" },
  bn: { done: "সম্পন্ন হিসেবে চিহ্নিত করুন", completed: "সম্পন্ন", prev: "আগের", next: "পরের", live: "লাইভ ক্লাস", join: "ক্লাসে যোগ দিন", notScheduled: "প্রশিক্ষক তারিখ ও লিংক এখানে জানাবেন।", resources: "রিসোর্স", feedback: "প্রশিক্ষকের মতামত" },
};

export default async function LessonPage({ params }: { params: Promise<{ locale: string; slug: string; lesson: string }> }) {
  const locale = await resolveLocale(params);
  const { slug, lesson: lessonId } = await params;
  const user = await requireUser(locale, `/${locale}/learn/${slug}/${lessonId}`);
  const c = COPY[locale];
  const lesson = await db.lesson.findFirst({ where: { id: lessonId, module: { course: { slug } } }, include: { module: true } });
  if (!lesson) notFound();
  // Checked here as well as in the layout: a crafted request can skip layouts but never the page.
  const [enrolled, course] = await Promise.all([
    db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: lesson.module.courseId } } }),
    db.course.findUniqueOrThrow({ where: { id: lesson.module.courseId }, select: { trainerId: true } }),
  ]);
  if (!enrolled && !canPreviewCourse(user, course)) redirect(`/${locale}/courses/${slug}`);

  const [progress, submission, siblings, questions] = await Promise.all([
    db.lessonProgress.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } }),
    lesson.kind === "ASSIGNMENT" ? db.assignmentSubmission.findUnique({ where: { lessonId_userId: { lessonId, userId: user.id } } }) : null,
    db.lesson.findMany({
      where: { module: { course: { slug } } },
      orderBy: [{ module: { sort: "asc" } }, { sort: "asc" }],
      select: { id: true },
    }),
    lesson.kind === "QUIZ" ? db.question.findMany({ where: { id: { in: lesson.questionIds } } }) : [],
  ]);
  const index = siblings.findIndex((item) => item.id === lessonId);
  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  const title = tr(locale, lesson.titleEn, lesson.titleBn);
  const resources = (lesson.resources as { name: string; url: string }[] | null) ?? [];

  return (
    <div>
      <h1 className="text-2xl md:text-3xl">{title}</h1>
      <div className="mt-5">
        <LessonBody locale={locale} videoUrl={lesson.videoUrl} body={tr(locale, lesson.bodyEn, lesson.bodyBn)} title={title} />
      </div>

      {lesson.kind === "LIVE" && (
        <div className="card mt-6 max-w-[70ch] p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><VideoCamera size={20} aria-hidden /> {c.live}</h2>
          {lesson.liveAt && <p className="mt-1">{formatDate(locale, lesson.liveAt, true)}</p>}
          {lesson.liveUrl ? <a href={lesson.liveUrl} rel="noopener" target="_blank" className="btn btn-primary btn-sm mt-3">{c.join}</a> : <p className="mt-1 text-muted">{c.notScheduled}</p>}
        </div>
      )}

      {resources.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">{c.resources}</h2>
          <ul className="mt-2 space-y-1">
            {resources.map((resource) => (
              <li key={resource.url}><a href={resource.url} className="link inline-flex items-center gap-1.5" rel="noopener"><DownloadSimple size={16} aria-hidden /> {resource.name}</a></li>
            ))}
          </ul>
        </div>
      )}

      {lesson.kind === "QUIZ" && (
        <div className="mt-6 max-w-[70ch]">
          <LessonQuizForm
            locale={locale}
            lessonId={lesson.id}
            questions={questions.map((question) => ({
              id: question.id,
              stem: tr(locale, question.stemEn, question.stemBn),
              options: (question.options as unknown as QuestionOption[]).map((option) => option[locale] || option.en),
            }))}
            bestScore={progress?.score ?? null}
          />
        </div>
      )}

      {lesson.kind === "ASSIGNMENT" && (
        <div className="mt-6 max-w-[70ch]">
          {submission?.feedback && (
            <div className="card mb-4 p-4">
              <p className="font-semibold">{c.feedback}</p>
              <p className="mt-1">{submission.feedback}</p>
            </div>
          )}
          <AssignmentForm locale={locale} lessonId={lesson.id} previousAnswer={submission?.answer ?? ""} status={submission?.status ?? null} />
        </div>
      )}

      {(lesson.kind === "VIDEO" || lesson.kind === "READING" || lesson.kind === "LIVE") && (
        <div className="mt-6">
          {progress ? (
            <p className="inline-flex items-center gap-2 font-semibold text-accent"><CheckCircle size={20} aria-hidden /> {c.completed}</p>
          ) : (
            <form action={completeLessonAction}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <SubmitButton>{c.done}</SubmitButton>
            </form>
          )}
        </div>
      )}

      <nav className="mt-10 flex flex-wrap justify-between gap-3 border-t border-line pt-5" aria-label="Lesson navigation">
        {previous ? <Link href={`/${locale}/learn/${slug}/${previous.id}`} className="btn btn-secondary btn-sm"><ArrowLeft size={16} aria-hidden /> {c.prev}</Link> : <span />}
        {next && <Link href={`/${locale}/learn/${slug}/${next.id}`} className="btn btn-secondary btn-sm">{c.next} <ArrowRight size={16} aria-hidden /></Link>}
      </nav>
    </div>
  );
}
