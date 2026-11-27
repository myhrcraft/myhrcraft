import Link from "next/link";
import { submitReviewAction } from "@/actions/learning";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

const COPY = {
  en: { title: "My courses", none: "You have not enrolled in a course yet.", browse: "Explore courses", open: "Continue", complete: "complete", finished: "Completed", review: "Rate this course", rating: "Your rating", comment: "Your review", send: "Send review", thanks: "Thanks. Your review is waiting for approval." },
  bn: { title: "আমার কোর্স", none: "আপনি এখনো কোনো কোর্সে ভর্তি হননি।", browse: "কোর্সগুলো দেখুন", open: "চালিয়ে যান", complete: "সম্পন্ন", finished: "শেষ হয়েছে", review: "এই কোর্সে রেটিং দিন", rating: "আপনার রেটিং", comment: "আপনার মতামত", send: "মতামত পাঠান", thanks: "ধন্যবাদ। আপনার মতামত অনুমোদনের অপেক্ষায় আছে।" },
};

export default async function MyCoursesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/courses`);
  const c = COPY[locale];
  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      course: {
        include: {
          reviews: { where: { userId: user.id } },
          modules: { select: { lessons: { select: { id: true, progress: { where: { userId: user.id }, select: { id: true } } } } } },
        },
      },
    },
  });
  return (
    <div className="max-w-4xl">
      <h1 className="section-title">{c.title}</h1>
      {enrollments.length === 0 ? (
        <div className="card mt-6 p-6">
          <p className="text-muted">{c.none}</p>
          <Link href={`/${locale}/courses`} className="btn btn-primary mt-4">{c.browse}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {enrollments.map((enrollment) => {
            const { course } = enrollment;
            const lessons = course.modules.flatMap((m) => m.lessons);
            const done = lessons.filter((lesson) => lesson.progress.length > 0).length;
            const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
            return (
              <li key={enrollment.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <h2 className="text-lg font-semibold">{tr(locale, course.titleEn, course.titleBn)}</h2>
                    <progress className="mt-2 block h-2 w-full max-w-sm accent-[var(--accent)]" max={100} value={percent} aria-label={`${percent}%`} />
                    <p className="mt-1 text-sm text-muted">{enrollment.completedAt ? c.finished : `${formatNumber(locale, percent)}% ${c.complete}`}</p>
                  </div>
                  <Link href={`/${locale}/learn/${course.slug}`} className="btn btn-primary btn-sm">{c.open}</Link>
                </div>
                {percent >= 50 && (
                  course.reviews.length > 0 ? (
                    <p className="mt-3 text-sm text-muted">{c.thanks}</p>
                  ) : (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-semibold">{c.review}</summary>
                      <form action={submitReviewAction} className="mt-3 grid max-w-md gap-3">
                        <input type="hidden" name="courseId" value={course.id} />
                        <div className="field">
                          <label htmlFor={`rating-${course.id}`} className="label">{c.rating}</label>
                          <select id={`rating-${course.id}`} name="rating" className="input" defaultValue="5">
                            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{"★".repeat(value)}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor={`body-${course.id}`} className="label">{c.comment}</label>
                          <textarea id={`body-${course.id}`} name="body" className="input" required minLength={3} maxLength={1000} />
                        </div>
                        <SubmitButton className="btn btn-secondary btn-sm justify-self-start">{c.send}</SubmitButton>
                      </form>
                    </details>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
