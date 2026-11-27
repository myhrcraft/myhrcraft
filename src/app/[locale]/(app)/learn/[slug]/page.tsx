import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { resolveLocale } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

/** Opens the first lesson the learner has not finished yet. */
export default async function LearnIndex({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const user = await requireUser(locale, `/${locale}/learn/${slug}`);
  const course = await db.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sort: "asc" },
        include: { lessons: { orderBy: { sort: "asc" }, select: { id: true, progress: { where: { userId: user.id }, select: { id: true } } } } },
      },
    },
  });
  if (!course) notFound();
  const lessons = course.modules.flatMap((module) => module.lessons);
  const next = lessons.find((lesson) => lesson.progress.length === 0) ?? lessons[0];
  if (!next) notFound();
  redirect(`/${locale}/learn/${slug}/${next.id}`);
}
