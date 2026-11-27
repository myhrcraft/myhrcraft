"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CURRICULUM } from "@/content/curriculum";
import {
  CHIP_POINTS,
  chipState,
  EXAM_DAY,
  isOnTime,
  QUIZ_DAYS,
  QUIZ_PASS_PERCENT,
  STREAK_BONUS_EVERY,
  STREAK_BONUS_POINTS,
  streakLength,
  type ChipRecord,
} from "@/lib/challenge-logic";
import { finalizeAttempt, tryFinishChallenge } from "@/lib/assessment";
import { isPdfSafeName } from "@/lib/certificates";
import { db } from "@/lib/db";
import { buildPaper, gradePaper, isPastDeadline, type Answers, type PaperItem } from "@/lib/exam-logic";
import { tr, type Locale } from "@/lib/i18n";
import { awardPoints, DIFFICULTY_POINTS, refreshPracticeBadges } from "@/lib/points";
import { isRateLimited } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";
import { saveUpload, UploadError } from "@/lib/storage";

// ---------- Practice Arena ----------

export interface PracticeResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  pointsEarned: number;
  alreadyEarned: boolean;
  guest: boolean;
}

export async function answerPracticeAction(slug: string, selectedIndex: number, locale: Locale): Promise<PracticeResult> {
  // Arguments arrive as JSON from the browser. An object here would become a database filter, so check types first.
  if (typeof slug !== "string" || !Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 20) throw new Error("Invalid answer");
  if (locale !== "en" && locale !== "bn") locale = "en";
  const question = await db.question.findFirstOrThrow({
    where: { slug, status: "PUBLISHED", pool: { in: ["PRACTICE", "BOTH"] } },
  });
  const correct = question.correctIndex === selectedIndex;
  const explanation = tr(locale, question.explanationEn, question.explanationBn);
  const base = { correct, correctIndex: question.correctIndex, explanation };

  const user = await getSessionUser();
  if (!user) return { ...base, pointsEarned: 0, alreadyEarned: false, guest: true };

  await db.practiceAttempt.create({ data: { userId: user.id, questionId: question.id, selectedIndex, correct } });
  if (!correct) return { ...base, pointsEarned: 0, alreadyEarned: false, guest: false };

  const points = DIFFICULTY_POINTS[question.difficulty];
  const earned = await awardPoints({
    userId: user.id,
    points,
    source: "PRACTICE",
    topic: question.topic,
    dedupeKey: `practice:${user.id}:${question.id}`,
  });
  if (earned) await refreshPracticeBadges(user.id);
  return { ...base, pointsEarned: earned ? points : 0, alreadyEarned: !earned, guest: false };
}

// ---------- Course lessons ----------

async function requireLessonAccess(lessonId: string, userId: string) {
  const lesson = await db.lesson.findUniqueOrThrow({
    where: { id: lessonId },
    include: { module: { include: { course: true } } },
  });
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: lesson.module.courseId } },
  });
  if (!enrollment) throw new Error("Not enrolled in this course");
  return { lesson, course: lesson.module.course, enrollment };
}

async function markLessonDone(userId: string, lessonId: string, courseId: string, score?: number) {
  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId, score },
    update: score === undefined ? {} : { score },
  });
  const [total, done] = await Promise.all([
    db.lesson.count({ where: { module: { courseId } } }),
    db.lessonProgress.count({ where: { userId, lesson: { module: { courseId } } } }),
  ]);
  if (total > 0 && done >= total) {
    await db.enrollment.updateMany({ where: { userId, courseId, completedAt: null }, data: { completedAt: new Date() } });
  }
}

export async function completeLessonAction(form: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const lessonId = String(form.get("lessonId"));
  const { course } = await requireLessonAccess(lessonId, user.id);
  await markLessonDone(user.id, lessonId, course.id);
  revalidatePath("/[locale]/(app)/learn/[slug]", "layout");
}

export interface LessonQuizState {
  percent?: number;
  passed?: boolean;
  review?: { id: string; correctIndex: number; selected: number | null; explanation: string }[];
  error?: string;
}

export async function submitLessonQuizAction(_prev: LessonQuizState, form: FormData): Promise<LessonQuizState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in." };
  const lessonId = String(form.get("lessonId"));
  const locale = String(form.get("locale")) as Locale;
  const { lesson, course } = await requireLessonAccess(lessonId, user.id);
  const questions = await db.question.findMany({ where: { id: { in: lesson.questionIds } } });
  const answers: Answers = {};
  for (const question of questions) {
    const value = form.get(`q-${question.id}`);
    if (value !== null) answers[question.id] = Number(value);
  }
  const paper: PaperItem[] = questions.map((q) => ({ q: q.id, order: [] }));
  const { percent } = gradePaper(paper, answers, new Map(questions.map((q) => [q.id, q.correctIndex])));
  const passed = percent >= lesson.passPercent;
  if (passed) await markLessonDone(user.id, lessonId, course.id, percent);
  revalidatePath("/[locale]/(app)/learn/[slug]", "layout");
  return {
    percent,
    passed,
    review: questions.map((q) => ({
      id: q.id,
      correctIndex: q.correctIndex,
      selected: answers[q.id] ?? null,
      explanation: tr(locale, q.explanationEn, q.explanationBn),
    })),
  };
}

export interface WorkState {
  ok?: boolean;
  error?: string;
}

export async function submitAssignmentAction(_prev: WorkState, form: FormData): Promise<WorkState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in." };
  const lessonId = String(form.get("lessonId"));
  const { course } = await requireLessonAccess(lessonId, user.id);
  const answer = String(form.get("answer") ?? "").trim();
  try {
    const fileKey = await saveUpload(form.get("file"), `assignments/${user.id}`);
    if (!answer && !fileKey) return { error: "Please write an answer or attach a file." };
    await db.assignmentSubmission.upsert({
      where: { lessonId_userId: { lessonId, userId: user.id } },
      create: { lessonId, userId: user.id, answer, fileKey },
      update: { answer, ...(fileKey ? { fileKey } : {}), status: "SUBMITTED" },
    });
    await markLessonDone(user.id, lessonId, course.id);
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }
  revalidatePath("/[locale]/(app)/learn/[slug]", "layout");
  return { ok: true };
}

export async function submitReviewAction(form: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const parsed = z
    .object({ courseId: z.string(), rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().min(3).max(1000) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { courseId, rating, body } = parsed.data;
  const enrolled = await db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId } } });
  if (!enrolled) return;
  // Reviews go live only after a staff member approves them.
  await db.review.upsert({
    where: { courseId_userId: { courseId, userId: user.id } },
    create: { courseId, userId: user.id, rating, body },
    update: { rating, body, published: false },
  });
  revalidatePath("/[locale]/(app)/dashboard/courses", "page");
}

// ---------- 30-Day chips ----------

async function loadChallenge(userId: string) {
  const enrollment = await db.challengeEnrollment.findUnique({
    where: { userId },
    include: { chips: true },
  });
  if (!enrollment) return null;
  const records = new Map<number, ChipRecord>(enrollment.chips.map((chip) => [chip.day, chip]));
  return { enrollment, records };
}

async function afterChipSaved(userId: string, enrollmentId: string, startsOn: Date, day: number, onTime: boolean) {
  await awardPoints({ userId, points: CHIP_POINTS, source: "CHIP", dedupeKey: `chip:${enrollmentId}:${day}` });
  if (!onTime) return;
  const fresh = await loadChallenge(userId);
  if (!fresh) return;
  const streak = streakLength(startsOn, new Date(), fresh.records);
  if (streak > 0 && streak % STREAK_BONUS_EVERY === 0) {
    await awardPoints({ userId, points: STREAK_BONUS_POINTS, source: "STREAK", dedupeKey: `chip-streak:${enrollmentId}:${streak}` });
  }
}

export async function submitChipAction(_prev: WorkState, form: FormData): Promise<WorkState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in." };
  const day = Number(form.get("day"));
  const challenge = await loadChallenge(user.id);
  if (!challenge) return { error: "You are not enrolled." };
  const { enrollment, records } = challenge;
  const now = new Date();
  const state = chipState(day, enrollment.startsOn, now, records);
  if (state === "locked") return { error: "This chip is not open yet." };
  if (QUIZ_DAYS.includes(day) || day === EXAM_DAY) return { error: "This chip has its own assessment." };

  const answer = String(form.get("answer") ?? "").trim();
  try {
    const fileKey = await saveUpload(form.get("file"), `chips/${user.id}`);
    if (!answer && !fileKey) return { error: "Please write an answer or attach a file." };
    const onTime = isOnTime(enrollment.startsOn, day, now);
    await db.chipProgress.upsert({
      where: { enrollmentId_day: { enrollmentId: enrollment.id, day } },
      create: { enrollmentId: enrollment.id, day, answer, fileKey, onTime },
      update: { answer, ...(fileKey ? { fileKey } : {}), status: "SUBMITTED" },
    });
    await afterChipSaved(user.id, enrollment.id, enrollment.startsOn, day, onTime);
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }
  revalidatePath("/[locale]/(app)/dashboard/challenge", "layout");
  return { ok: true };
}

export interface ChipQuizState {
  percent?: number;
  passed?: boolean;
  error?: string;
}

export async function submitChipQuizAction(_prev: ChipQuizState, form: FormData): Promise<ChipQuizState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in." };
  const day = Number(form.get("day"));
  if (!QUIZ_DAYS.includes(day)) return { error: "Not a quiz day." };
  const challenge = await loadChallenge(user.id);
  if (!challenge) return { error: "You are not enrolled." };
  const { enrollment, records } = challenge;
  const now = new Date();
  if (chipState(day, enrollment.startsOn, now, records) === "locked") return { error: "This chip is not open yet." };

  const week = CURRICULUM.find((item) => item.day === day)?.week;
  const questions = await db.question.findMany({ where: { challengeWeek: week, status: "PUBLISHED" } });
  if (questions.length === 0) return { error: "This quiz has no questions yet." };

  const answers: Answers = {};
  for (const question of questions) {
    const value = form.get(`q-${question.id}`);
    if (value !== null) answers[question.id] = Number(value);
  }
  const { percent } = gradePaper(
    questions.map((q) => ({ q: q.id, order: [] })),
    answers,
    new Map(questions.map((q) => [q.id, q.correctIndex])),
  );
  const passed = percent >= QUIZ_PASS_PERCENT;
  const previous = records.get(day);
  // Keep the best score, so a retake can never undo a pass.
  if (!previous || (previous.quizPercent ?? 0) < percent) {
    const onTime = isOnTime(enrollment.startsOn, day, now);
    await db.chipProgress.upsert({
      where: { enrollmentId_day: { enrollmentId: enrollment.id, day } },
      create: { enrollmentId: enrollment.id, day, quizPercent: percent, onTime, status: "APPROVED" },
      update: { quizPercent: percent, onTime },
    });
  }
  if (passed) {
    await awardPoints({ userId: user.id, points: CHIP_POINTS * 2, source: "QUIZ", dedupeKey: `chip-quiz:${enrollment.id}:${day}` });
  }
  revalidatePath("/[locale]/(app)/dashboard/challenge", "layout");
  return { percent, passed };
}

// ---------- Exams ----------

async function buildAttempt(userId: string, examId: string, bookingId: string | null) {
  const exam = await db.exam.findUniqueOrThrow({ where: { id: examId } });
  const pool = await db.question.findMany({
    where: { status: "PUBLISHED", pool: { in: ["EXAM", "BOTH"] } },
    select: { id: true, options: true },
  });
  const paper = buildPaper(
    pool.map((q) => ({ id: q.id, optionCount: (q.options as unknown[]).length })),
    exam.questionCount,
  );
  const now = new Date();
  return db.examAttempt.create({
    data: {
      userId,
      examId,
      bookingId,
      startedAt: now,
      deadlineAt: new Date(now.getTime() + exam.durationMin * 60_000),
      paper: paper as unknown as object,
    },
  });
}

export async function startBookedExamAction(form: FormData) {
  const locale = String(form.get("locale") ?? "en");
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/sign-in`);
  const bookingId = String(form.get("bookingId"));
  const booking = await db.examBooking.findFirst({
    where: { id: bookingId, userId: user.id },
    include: { session: true, attempt: true },
  });
  if (!booking || !["CONFIRMED", "USED"].includes(booking.status)) redirect(`/${locale}/dashboard/exams`);
  if (booking.attempt) redirect(`/${locale}/exam/${booking.attempt.id}`);

  const now = new Date();
  if (now < booking.session.startsAt || now > booking.session.endsAt) {
    redirect(`/${locale}/dashboard/exams?window=closed`);
  }
  const attempt = await buildAttempt(user.id, booking.examId, booking.id);
  await db.examBooking.update({ where: { id: booking.id }, data: { status: "USED" } });
  redirect(`/${locale}/exam/${attempt.id}`);
}

const CHALLENGE_EXAM_ATTEMPTS = 2;

export async function startChallengeExamAction(form: FormData) {
  const locale = String(form.get("locale") ?? "en");
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/sign-in`);
  const challenge = await loadChallenge(user.id);
  if (!challenge) redirect(`/${locale}/30-day-certification`);
  const state = chipState(EXAM_DAY, challenge.enrollment.startsOn, new Date(), challenge.records);
  if (state === "locked") redirect(`/${locale}/dashboard/challenge`);

  const exam = await db.exam.findFirst({ where: { isChallengeFinal: true } });
  if (!exam) redirect(`/${locale}/dashboard/challenge`);

  const open = await db.examAttempt.findFirst({ where: { userId: user.id, examId: exam.id, submittedAt: null } });
  if (open) redirect(`/${locale}/exam/${open.id}`);

  const used = await db.examAttempt.count({ where: { userId: user.id, examId: exam.id } });
  if (used >= CHALLENGE_EXAM_ATTEMPTS) redirect(`/${locale}/dashboard/challenge/30`);

  const attempt = await buildAttempt(user.id, exam.id, null);
  redirect(`/${locale}/exam/${attempt.id}`);
}

export async function saveExamAnswerAction(attemptId: string, questionId: string, selected: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false };
  // Server actions accept any value from the browser: only a real option number may be stored.
  if (typeof attemptId !== "string" || typeof questionId !== "string" || !Number.isInteger(selected) || selected < 0 || selected > 20) return { ok: false };
  const attempt = await db.examAttempt.findFirst({ where: { id: attemptId, userId: user.id, submittedAt: null } });
  if (!attempt || isPastDeadline(attempt.deadlineAt, new Date())) return { ok: false };
  const paper = attempt.paper as unknown as PaperItem[];
  if (!paper.some((item) => item.q === questionId)) return { ok: false };
  const answers = { ...(attempt.answers as Answers), [questionId]: selected };
  await db.examAttempt.update({ where: { id: attempt.id }, data: { answers } });
  return { ok: true };
}

export async function logTabSwitchAction(attemptId: string) {
  if (typeof attemptId !== "string") return;
  const user = await getSessionUser();
  if (!user || (await isRateLimited("tab-switch", 60))) return;
  await db.examAttempt.updateMany({
    where: { id: attemptId, userId: user.id, submittedAt: null },
    data: { tabSwitches: { increment: 1 } },
  });
}

export async function submitExamAction(form: FormData) {
  const locale = String(form.get("locale") ?? "en");
  const attemptId = String(form.get("attemptId"));
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/sign-in`);
  const attempt = await db.examAttempt.findFirst({ where: { id: attemptId, userId: user.id } });
  if (!attempt) redirect(`/${locale}/dashboard/exams`);
  await finalizeAttempt(attempt.id);
  redirect(`/${locale}/exam/${attempt.id}`);
}

// ---------- Profile ----------

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

export async function updateProfileAction(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in." };
  const name = String(form.get("name") ?? "").trim();
  const certificateName = String(form.get("certificateName") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const company = String(form.get("company") ?? "").trim();
  const handle = String(form.get("handle") ?? "").trim().toLowerCase();
  const leaderboardOptIn = form.get("leaderboardOptIn") === "on";
  const isPublicProfile = form.get("isPublicProfile") === "on";
  const bn = form.get("locale") === "bn";

  if (name.length < 2) return { error: bn ? "নাম লিখুন।" : "Please enter your name." };
  if (certificateName && !isPdfSafeName(certificateName)) {
    return { error: bn ? "সনদের নাম ইংরেজি অক্ষরে লিখুন।" : "Please write your certificate name in English letters." };
  }
  if (handle && !/^[a-z0-9-]{3,30}$/.test(handle)) {
    return { error: bn ? "প্রোফাইল ঠিকানায় শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন ব্যবহার করুন (৩-৩০ অক্ষর)।" : "Your profile address can use lowercase letters, numbers and hyphens (3-30 characters)." };
  }
  if (isPublicProfile && !handle) {
    return { error: bn ? "পাবলিক প্রোফাইলের জন্য একটি প্রোফাইল ঠিকানা দিন।" : "Choose a profile address to make your profile public." };
  }
  if (handle) {
    const taken = await db.user.findFirst({ where: { handle, id: { not: user.id } }, select: { id: true } });
    if (taken) return { error: bn ? "এই প্রোফাইল ঠিকানাটি ইতিমধ্যে নেওয়া হয়েছে।" : "That profile address is taken." };
  }
  await db.user.update({
    where: { id: user.id },
    data: {
      name,
      certificateName: certificateName || null,
      phone: phone || null,
      company: company || null,
      handle: handle || null,
      leaderboardOptIn,
      isPublicProfile,
    },
  });
  // Saving an English-letter name may unblock a certificate that was waiting for one.
  await tryFinishChallenge(user.id);
  revalidatePath("/[locale]/(app)/dashboard", "layout");
  return { ok: true };
}
