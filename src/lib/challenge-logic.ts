// Pure rules for the 30-Day HR Certification. No database access, so they stay unit-tested.

const DAY_MS = 24 * 60 * 60 * 1000;

export const CATCH_UP_HOURS = 48;
export const QUIZ_PASS_PERCENT = 60;
export const CAPSTONE_PASS = 60;
export const QUIZ_DAYS = [7, 14, 21, 28];
export const CAPSTONE_DAY = 29;
export const EXAM_DAY = 30;
export const CHIP_POINTS = 10;
export const STREAK_BONUS_EVERY = 7;
export const STREAK_BONUS_POINTS = 25;

export const CAPSTONE_RUBRIC = [
  { key: "accuracy", en: "Accuracy and legal compliance", bn: "নির্ভুলতা ও আইনি সম্মতি", max: 25 },
  { key: "practical", en: "Practical usefulness", bn: "বাস্তব প্রয়োগযোগ্যতা", max: 25 },
  { key: "complete", en: "Completeness", bn: "সম্পূর্ণতা", max: 25 },
  { key: "clarity", en: "Clarity and presentation", bn: "স্পষ্টতা ও উপস্থাপনা", max: 25 },
] as const;

export type ChipState = "locked" | "open" | "done" | "missed";

export interface ChipRecord {
  day: number;
  submittedAt: Date;
  onTime: boolean;
  quizPercent?: number | null;
}

export function unlockAt(startsOn: Date, day: number): Date {
  return new Date(startsOn.getTime() + (day - 1) * DAY_MS);
}

/** Last moment a chip counts as on time: its own day plus the catch-up window. */
export function catchUpDeadline(startsOn: Date, day: number): Date {
  return new Date(unlockAt(startsOn, day).getTime() + DAY_MS + CATCH_UP_HOURS * 60 * 60 * 1000);
}

export function isOnTime(startsOn: Date, day: number, at: Date): boolean {
  return at.getTime() <= catchUpDeadline(startsOn, day).getTime();
}

export function isChipComplete(day: number, record: ChipRecord | undefined): boolean {
  if (!record) return false;
  if (QUIZ_DAYS.includes(day)) return (record.quizPercent ?? 0) >= QUIZ_PASS_PERCENT;
  return true;
}

/** A week's quiz must be passed to open the next week; Day 30 also needs the capstone submitted. */
export function gatePassed(day: number, records: Map<number, ChipRecord>): boolean {
  if (day === EXAM_DAY) return records.has(CAPSTONE_DAY);
  const previousQuiz = QUIZ_DAYS.filter((q) => q < day).at(-1);
  if (previousQuiz === undefined) return true;
  return isChipComplete(previousQuiz, records.get(previousQuiz));
}

export function chipState(day: number, startsOn: Date, now: Date, records: Map<number, ChipRecord>): ChipState {
  if (isChipComplete(day, records.get(day))) return "done";
  if (now.getTime() < unlockAt(startsOn, day).getTime()) return "locked";
  if (!gatePassed(day, records)) return "locked";
  if (now.getTime() > catchUpDeadline(startsOn, day).getTime()) return "missed";
  return "open";
}

export function currentDay(startsOn: Date, now: Date): number {
  const elapsed = Math.floor((now.getTime() - startsOn.getTime()) / DAY_MS) + 1;
  return Math.min(30, Math.max(0, elapsed));
}

/** Counts back from today. A chip still inside its catch-up window does not break the streak. */
export function streakLength(startsOn: Date, now: Date, records: Map<number, ChipRecord>): number {
  let streak = 0;
  for (let day = currentDay(startsOn, now); day >= 1; day--) {
    const record = records.get(day);
    if (isChipComplete(day, record) && record?.onTime) {
      streak++;
    } else if (now.getTime() > catchUpDeadline(startsOn, day).getTime()) {
      break;
    }
  }
  return streak;
}

export function capstonePercent(scores: { total: number }[]): number | null {
  // Two independent assessors are required before a capstone has a result.
  if (scores.length < 2) return null;
  return Math.round(scores.reduce((sum, s) => sum + s.total, 0) / scores.length);
}

export function finalGrade(capstone: number, exam: number): string {
  const combined = Math.round(capstone * 0.4 + exam * 0.6);
  if (combined >= 85) return "Distinction";
  if (combined >= 70) return "Merit";
  return "Pass";
}
