// Internal grading and certification. Deliberately not in a "use server" file: exports there
// become public endpoints, and these functions trust their arguments.

import { capstonePercent, CAPSTONE_DAY, CAPSTONE_PASS, EXAM_DAY, finalGrade } from "@/lib/challenge-logic";
import { isPdfSafeName, issueCertificate } from "@/lib/certificates";
import { db } from "@/lib/db";
import { gradePaper, type Answers, type PaperItem } from "@/lib/exam-logic";
import { awardBadge, awardPoints } from "@/lib/points";

/** Issues the 30-day certificate once both the capstone result and the exam pass exist. */
export async function tryFinishChallenge(userId: string) {
  const enrollment = await db.challengeEnrollment.findUnique({
    where: { userId },
    include: { chips: { where: { day: CAPSTONE_DAY }, include: { scores: true } }, user: true },
  });
  if (!enrollment || enrollment.finishedAt) return;
  const capstone = capstonePercent(enrollment.chips[0]?.scores ?? []);
  if (capstone === null || capstone < CAPSTONE_PASS) return;

  const exam = await db.exam.findFirst({ where: { isChallengeFinal: true } });
  if (!exam) return;
  const best = await db.examAttempt.findFirst({
    where: { userId, examId: exam.id, passed: true },
    orderBy: { percent: "desc" },
  });
  if (!best || best.percent === null) return;

  const holder = enrollment.user.certificateName ?? enrollment.user.name;
  if (!isPdfSafeName(holder)) return; // The dashboard prompts for an English-letter name first.

  await issueCertificate({
    userId,
    holderName: holder,
    email: enrollment.user.email,
    title: exam.certificateTitle,
    competencies: exam.competencies,
    grade: finalGrade(capstone, best.percent),
    sourceType: "CHALLENGE",
    sourceId: enrollment.id,
  });
  await db.challengeEnrollment.update({ where: { id: enrollment.id }, data: { finishedAt: new Date() } });
  await awardBadge(userId, "finisher_30");
}

/** Grades on the server. Also runs when the deadline has passed, so a closed tab still gets a result. */
export async function finalizeAttempt(attemptId: string) {
  const attempt = await db.examAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: { exam: true, user: true, booking: true },
  });
  if (attempt.submittedAt) return attempt;

  const paper = attempt.paper as unknown as PaperItem[];
  const answers = attempt.answers as Answers;
  const questions = await db.question.findMany({
    where: { id: { in: paper.map((item) => item.q) } },
    select: { id: true, correctIndex: true },
  });
  const { correct, percent } = gradePaper(paper, answers, new Map(questions.map((q) => [q.id, q.correctIndex])));
  const passed = percent >= attempt.exam.passPercent;

  // Conditional update: a double submit cannot grade or award anything twice.
  const claimed = await db.examAttempt.updateMany({
    where: { id: attempt.id, submittedAt: null },
    data: { submittedAt: new Date(), correct, percent, passed },
  });
  if (claimed.count === 0) return db.examAttempt.findUniqueOrThrow({ where: { id: attempt.id }, include: { exam: true, user: true, booking: true } });

  if (passed) {
    await awardPoints({ userId: attempt.userId, points: 100, source: "EXAM", dedupeKey: `exam:${attempt.userId}:${attempt.examId}` });
    if (attempt.exam.isChallengeFinal) {
      const enrollment = await db.challengeEnrollment.findUnique({ where: { userId: attempt.userId } });
      if (enrollment) {
        await db.chipProgress.upsert({
          where: { enrollmentId_day: { enrollmentId: enrollment.id, day: EXAM_DAY } },
          create: { enrollmentId: enrollment.id, day: EXAM_DAY, quizPercent: percent, status: "APPROVED" },
          update: { quizPercent: percent },
        });
      }
      await tryFinishChallenge(attempt.userId);
    } else {
      const holder = attempt.user.certificateName ?? attempt.user.name;
      if (isPdfSafeName(holder)) {
        await issueCertificate({
          userId: attempt.userId,
          holderName: holder,
          email: attempt.user.email,
          title: attempt.exam.certificateTitle,
          competencies: attempt.exam.competencies,
          grade: percent >= 85 ? "Distinction" : percent >= 70 ? "Merit" : "Pass",
          sourceType: "EXAM",
          sourceId: attempt.id,
        });
      }
    }
  }
  return db.examAttempt.findUniqueOrThrow({ where: { id: attempt.id }, include: { exam: true, user: true, booking: true } });
}
