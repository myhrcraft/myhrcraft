import { db } from "@/lib/db";
import { activityStreak } from "@/lib/exam-logic";
import { dhakaDay } from "@/lib/i18n";
import type { Difficulty, PointSource, Prisma } from "@/generated/prisma/client";

export const DIFFICULTY_POINTS: Record<Difficulty, number> = { EASY: 5, MEDIUM: 10, HARD: 20 };

export const BADGES = {
  first_solve: { en: "First solve", bn: "প্রথম সমাধান" },
  ten_solved: { en: "10 questions solved", bn: "১০টি প্রশ্নের সমাধান" },
  fifty_solved: { en: "50 questions solved", bn: "৫০টি প্রশ্নের সমাধান" },
  streak_7: { en: "7-day streak", bn: "৭ দিনের ধারা" },
  streak_30: { en: "30-day streak", bn: "৩০ দিনের ধারা" },
  finisher_30: { en: "30-day finisher", bn: "৩০ দিন সম্পন্নকারী" },
  certified: { en: "MYHRCRAFT certified", bn: "MYHRCRAFT সনদপ্রাপ্ত" },
} as const;
export type BadgeKey = keyof typeof BADGES;

/** Returns false when the dedupe key was already used, so nothing is ever double-counted. */
export async function awardPoints(input: {
  userId: string;
  points: number;
  source: PointSource;
  dedupeKey: string;
  topic?: string | null;
}): Promise<boolean> {
  const result = await db.pointEvent.createMany({ data: [input], skipDuplicates: true });
  return result.count > 0;
}

export async function awardBadge(userId: string, badge: BadgeKey) {
  await db.userBadge.createMany({ data: [{ userId, badge }], skipDuplicates: true });
}

export async function userStreak(userId: string): Promise<number> {
  const since = new Date(Date.now() - 400 * 86_400_000);
  const events = await db.pointEvent.findMany({
    where: { userId, createdAt: { gte: since } },
    select: { createdAt: true },
  });
  return activityStreak(events.map((e) => dhakaDay(e.createdAt)), dhakaDay());
}

export async function refreshPracticeBadges(userId: string) {
  const solved = await db.pointEvent.count({ where: { userId, source: "PRACTICE" } });
  if (solved >= 1) await awardBadge(userId, "first_solve");
  if (solved >= 10) await awardBadge(userId, "ten_solved");
  if (solved >= 50) await awardBadge(userId, "fifty_solved");
  const streak = await userStreak(userId);
  if (streak >= 7) await awardBadge(userId, "streak_7");
  if (streak >= 30) await awardBadge(userId, "streak_30");
}

export type LeaderboardPeriod = "week" | "month" | "all";

export function periodStart(period: LeaderboardPeriod, now = new Date()): Date | undefined {
  if (period === "week") return new Date(now.getTime() - 7 * 86_400_000);
  if (period === "month") {
    const day = dhakaDay(now);
    return new Date(`${day.slice(0, 7)}-01T00:00:00+06:00`);
  }
  return undefined;
}

/** Learners who did not opt in still rank, but under a neutral label instead of their name. */
export function anonymousLabel(userId: string): string {
  return `#${userId.slice(-5).toUpperCase()}`;
}

export async function leaderboard(options: {
  period: LeaderboardPeriod;
  topic?: string;
  cohortId?: string;
  limit?: number;
}) {
  const since = periodStart(options.period);
  const where: Prisma.PointEventWhereInput = {
    ...(since ? { createdAt: { gte: since } } : {}),
    ...(options.topic ? { topic: options.topic } : {}),
    ...(options.cohortId
      ? { source: { in: ["CHIP", "STREAK", "QUIZ"] }, user: { challenge: { cohortId: options.cohortId } } }
      : {}),
  };
  const rows = await db.pointEvent.groupBy({
    by: ["userId"],
    where,
    _sum: { points: true },
    orderBy: { _sum: { points: "desc" } },
    take: options.limit ?? 50,
  });
  const users = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.userId) } },
    select: { id: true, name: true, handle: true, leaderboardOptIn: true, isPublicProfile: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows.map((row, index) => {
    const user = byId.get(row.userId);
    const visible = Boolean(user?.leaderboardOptIn);
    return {
      rank: index + 1,
      userId: row.userId,
      points: row._sum.points ?? 0,
      visible,
      name: visible ? (user?.name ?? "") : anonymousLabel(row.userId),
      handle: visible && user?.isPublicProfile ? user.handle : null,
    };
  });
}

/** Today's question is the same for everyone and changes at midnight in Bangladesh. */
export function dailyIndex(day: string, count: number): number {
  let hash = 0;
  for (const char of day) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return count === 0 ? 0 : hash % count;
}
