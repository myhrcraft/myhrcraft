// Pure exam rules: paper building and grading. Correct answers never leave the server.

export interface PaperItem {
  q: string;
  order: number[];
}

export type Answers = Record<string, number>;

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildPaper(
  pool: { id: string; optionCount: number }[],
  count: number,
  random: () => number = Math.random,
): PaperItem[] {
  if (pool.length < count) {
    throw new Error(`Question bank has ${pool.length} questions but the exam needs ${count}`);
  }
  return shuffle(pool, random)
    .slice(0, count)
    .map((question) => ({
      q: question.id,
      order: shuffle(
        Array.from({ length: question.optionCount }, (_, index) => index),
        random,
      ),
    }));
}

export function gradePaper(paper: PaperItem[], answers: Answers, correctByQuestion: Map<string, number>) {
  let correct = 0;
  for (const item of paper) {
    if (answers[item.q] !== undefined && answers[item.q] === correctByQuestion.get(item.q)) correct++;
  }
  const percent = paper.length === 0 ? 0 : Math.round((correct / paper.length) * 100);
  return { correct, total: paper.length, percent };
}

/** The server clock is the only clock that counts; a grace period covers the final autosave. */
export function isPastDeadline(deadlineAt: Date, now: Date, graceSeconds = 15): boolean {
  return now.getTime() > deadlineAt.getTime() + graceSeconds * 1000;
}

export function seatsLeft(seats: number, confirmed: number, activeHolds: number): number {
  return Math.max(0, seats - confirmed - activeHolds);
}

/** Early-bird pricing applies until the end of the cutoff moment. */
export function batchPrice(price: number, earlyBird: number | null | undefined, until: Date | null | undefined, now: Date) {
  if (earlyBird && until && now.getTime() <= until.getTime()) return { amount: earlyBird, isEarlyBird: true };
  return { amount: price, isEarlyBird: false };
}

export function applyCoupon(
  subtotal: number,
  coupon: { percentOff?: number | null; flatOffBdt?: number | null } | null,
): { discount: number; amount: number } {
  if (!coupon) return { discount: 0, amount: subtotal };
  const percent = coupon.percentOff ? Math.round((subtotal * coupon.percentOff) / 100) : 0;
  const discount = Math.min(subtotal, percent + (coupon.flatOffBdt ?? 0));
  return { discount, amount: subtotal - discount };
}

/** Consecutive days of activity ending today or yesterday. Days are YYYY-MM-DD strings. */
export function activityStreak(days: string[], today: string): number {
  const seen = new Set(days);
  const step = (day: string, delta: number) =>
    new Date(new Date(`${day}T00:00:00Z`).getTime() + delta * 86_400_000).toISOString().slice(0, 10);
  let cursor = seen.has(today) ? today : step(today, -1);
  let streak = 0;
  while (seen.has(cursor)) {
    streak++;
    cursor = step(cursor, -1);
  }
  return streak;
}
