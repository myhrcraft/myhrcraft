import { db } from "@/lib/db";
import { dailyIndex } from "@/lib/points";
import { dhakaDay } from "@/lib/i18n";
import { seatsLeft } from "@/lib/exam-logic";

export const HOLD_MINUTES = 30;

/** Published question options as stored: [{ en, bn }]. */
export type QuestionOption = { en: string; bn: string };

export function holdCutoff(now = new Date()): Date {
  return new Date(now.getTime() - HOLD_MINUTES * 60_000);
}

export async function batchSeatsLeft(batchId: string, seats: number): Promise<number> {
  const [confirmed, holds] = await Promise.all([
    db.registration.count({ where: { batchId, status: "CONFIRMED" } }),
    db.registration.count({ where: { batchId, status: "PENDING", createdAt: { gte: holdCutoff() } } }),
  ]);
  return seatsLeft(seats, confirmed, holds);
}

export async function upcomingBatches(limit?: number) {
  const batches = await db.batch.findMany({
    where: { published: true, startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
    take: limit,
    include: { trainer: { select: { name: true } } },
  });
  return Promise.all(batches.map(async (batch) => ({ ...batch, seatsLeft: await batchSeatsLeft(batch.id, batch.seats) })));
}

export async function publishedCourses(limit?: number) {
  return db.course.findMany({
    where: { published: true },
    orderBy: [{ sort: "asc" }, { createdAt: "desc" }],
    take: limit,
    include: {
      trainer: { select: { name: true, handle: true } },
      modules: { select: { _count: { select: { lessons: true } } } },
    },
  });
}

export async function publishedPosts(limit?: number, category?: string) {
  return db.post.findMany({
    where: { status: "PUBLISHED", ...(category ? { category } : {}) },
    orderBy: { publishedAt: "desc" },
    take: limit,
    include: { author: { select: { name: true, handle: true } } },
  });
}

export async function trustContent() {
  const [testimonials, logos, stats] = await Promise.all([
    db.testimonial.findMany({ where: { published: true }, orderBy: { sort: "asc" } }),
    db.clientLogo.findMany({ where: { published: true }, orderBy: { sort: "asc" } }),
    db.siteStat.findMany({ where: { published: true }, orderBy: { sort: "asc" } }),
  ]);
  return { testimonials, logos, stats };
}

const practiceFilter = { status: "PUBLISHED" as const, pool: { in: ["PRACTICE" as const, "BOTH" as const] } };

export async function todaysQuestion() {
  const count = await db.question.count({ where: practiceFilter });
  if (count === 0) return null;
  return db.question.findFirst({
    where: practiceFilter,
    orderBy: { createdAt: "asc" },
    skip: dailyIndex(dhakaDay(), count),
  });
}

export async function practiceQuestions(filter: { topic?: string; difficulty?: "EASY" | "MEDIUM" | "HARD" }) {
  return db.question.findMany({
    where: { ...practiceFilter, ...(filter.topic ? { topic: filter.topic } : {}), ...(filter.difficulty ? { difficulty: filter.difficulty } : {}) },
    orderBy: { createdAt: "asc" },
    select: { slug: true, stemEn: true, stemBn: true, difficulty: true, topic: true, isPublicPage: true },
  });
}

export const TOPICS: Record<string, { en: string; bn: string }> = {
  "labour-law": { en: "Labour law", bn: "শ্রম আইন" },
  recruitment: { en: "Recruitment", bn: "নিয়োগ" },
  payroll: { en: "Pay and payroll", bn: "বেতন ও পে-রোল" },
  performance: { en: "Performance", bn: "পারফরম্যান্স" },
  relations: { en: "Employee relations", bn: "কর্মী সম্পর্ক" },
};

export const BLOG_CATEGORIES: Record<string, { en: string; bn: string }> = {
  "labour-law": { en: "Labour law", bn: "শ্রম আইন" },
  recruitment: { en: "Recruitment", bn: "নিয়োগ" },
  payroll: { en: "Payroll", bn: "পে-রোল" },
  leadership: { en: "Leadership", bn: "নেতৃত্ব" },
  templates: { en: "Templates", bn: "টেমপ্লেট" },
};
