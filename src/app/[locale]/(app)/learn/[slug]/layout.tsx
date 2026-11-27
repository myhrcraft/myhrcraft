import { BookOpen, CheckCircle, ClipboardText, Exam, PlayCircle, VideoCamera } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { canPreviewCourse } from "@/lib/access";

const ICONS = { VIDEO: PlayCircle, READING: BookOpen, QUIZ: Exam, ASSIGNMENT: ClipboardText, LIVE: VideoCamera };

export default async function LearnLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string; slug: string }> }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const user = await requireUser(locale, `/${locale}/learn/${slug}`);
  const course = await db.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sort: "asc" },
        include: {
          lessons: {
            orderBy: { sort: "asc" },
            select: { id: true, titleEn: true, titleBn: true, kind: true, progress: { where: { userId: user.id }, select: { id: true } } },
          },
        },
      },
    },
  });
  if (!course) notFound();
  const enrolled = await db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } });
  if (!enrolled && !canPreviewCourse(user, course)) redirect(`/${locale}/courses/${slug}`);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0">{children}</div>
      <aside className="xl:sticky xl:top-20 xl:self-start">
        <Link href={`/${locale}/learn/${slug}`} className="font-semibold hover:text-accent">{tr(locale, course.titleEn, course.titleBn)}</Link>
        <nav aria-label={tr(locale, course.titleEn, course.titleBn)} className="mt-3 space-y-4">
          {course.modules.map((module) => (
            <div key={module.id}>
              <p className="mb-1 text-sm font-semibold text-muted">{tr(locale, module.titleEn, module.titleBn)}</p>
              <ul>
                {module.lessons.map((lesson) => {
                  const done = lesson.progress.length > 0;
                  const Icon = done ? CheckCircle : ICONS[lesson.kind];
                  return (
                    <li key={lesson.id}>
                      <Link href={`/${locale}/learn/${slug}/${lesson.id}`} className="flex min-h-10 items-start gap-2 px-2 py-1.5 text-[0.925rem] hover:bg-sunken">
                        <Icon size={18} weight={done ? "fill" : "regular"} className={`mt-0.5 flex-none ${done ? "text-accent" : "text-muted"}`} aria-hidden />
                        <span>{tr(locale, lesson.titleEn, lesson.titleBn)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </div>
  );
}
