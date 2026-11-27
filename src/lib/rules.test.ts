import { describe, expect, it } from "vitest";
import { isLate, projectBalance, sortProjects, taskProgress, trainerFees } from "./project-logic";
import {
  capstonePercent,
  catchUpDeadline,
  chipState,
  currentDay,
  finalGrade,
  gatePassed,
  isOnTime,
  streakLength,
  type ChipRecord,
} from "./challenge-logic";
import {
  activityStreak,
  applyCoupon,
  batchPrice,
  buildPaper,
  gradePaper,
  isPastDeadline,
  seatsLeft,
} from "./exam-logic";
import { dhakaDay, dhakaMidnight, formatBdt } from "./i18n";
import { assessValidation } from "./payment-logic";

const start = new Date("2026-11-01T00:00:00+06:00");
const at = (day: number, hour = 12) => new Date(start.getTime() + (day - 1) * 86_400_000 + hour * 3_600_000);
const records = (...items: Partial<ChipRecord & { day: number }>[]) =>
  new Map(items.map((r) => [r.day!, { submittedAt: start, onTime: true, ...r } as ChipRecord]));

describe("30-day chips", () => {
  it("locks future days and opens today's chip", () => {
    expect(chipState(1, start, at(1), new Map())).toBe("open");
    expect(chipState(2, start, at(1), new Map())).toBe("locked");
  });

  it("gives a missed chip 48 hours of catch-up before it counts as missed", () => {
    expect(chipState(1, start, at(3, 23), new Map())).toBe("open");
    expect(chipState(1, start, at(4, 1), new Map())).toBe("missed");
    expect(isOnTime(start, 1, catchUpDeadline(start, 1))).toBe(true);
    expect(isOnTime(start, 1, new Date(catchUpDeadline(start, 1).getTime() + 1))).toBe(false);
  });

  it("keeps week 2 locked until the week 1 quiz is passed", () => {
    const failed = records({ day: 7, quizPercent: 40 });
    expect(chipState(8, start, at(8), failed)).toBe("locked");
    expect(chipState(7, start, at(8), failed)).toBe("open");
    expect(chipState(8, start, at(8), records({ day: 7, quizPercent: 60 }))).toBe("open");
  });

  it("opens Day 30 only after the capstone is submitted", () => {
    expect(gatePassed(30, new Map())).toBe(false);
    expect(gatePassed(30, records({ day: 29 }))).toBe(true);
  });

  it("does not break the streak while a chip is still in its catch-up window", () => {
    expect(streakLength(start, at(3), records({ day: 1 }))).toBe(1);
    expect(streakLength(start, at(2), records({ day: 1 }, { day: 2 }))).toBe(2);
  });

  it("breaks the streak after a chip passes its catch-up window or was late", () => {
    expect(streakLength(start, at(5), records({ day: 1 }, { day: 5 }))).toBe(1);
    expect(streakLength(start, at(2), records({ day: 1, onTime: false }, { day: 2 }))).toBe(1);
  });

  it("clamps the current day to the 30-day program", () => {
    expect(currentDay(start, new Date(start.getTime() - 1000))).toBe(0);
    expect(currentDay(start, at(45))).toBe(30);
  });

  it("needs two assessors before a capstone has a result", () => {
    expect(capstonePercent([{ total: 80 }])).toBeNull();
    expect(capstonePercent([{ total: 80 }, { total: 71 }])).toBe(76);
  });

  it("weights the final grade 40% capstone and 60% exam", () => {
    expect(finalGrade(90, 85)).toBe("Distinction");
    expect(finalGrade(70, 70)).toBe("Merit");
    expect(finalGrade(60, 60)).toBe("Pass");
  });
});

describe("exam engine", () => {
  const pool = Array.from({ length: 10 }, (_, i) => ({ id: `q${i}`, optionCount: 4 }));

  it("draws the requested count with no repeated questions and a full option order", () => {
    const paper = buildPaper(pool, 5);
    expect(paper).toHaveLength(5);
    expect(new Set(paper.map((p) => p.q)).size).toBe(5);
    for (const item of paper) expect([...item.order].sort()).toEqual([0, 1, 2, 3]);
  });

  it("refuses to build an exam the bank cannot fill", () => {
    expect(() => buildPaper(pool, 11)).toThrow(/Question bank/);
  });

  it("grades by the original option index and counts blanks as wrong", () => {
    const paper = [
      { q: "a", order: [3, 2, 1, 0] },
      { q: "b", order: [0, 1, 2, 3] },
      { q: "c", order: [0, 1, 2, 3] },
      { q: "d", order: [0, 1, 2, 3] },
    ];
    const correct = new Map([["a", 0], ["b", 1], ["c", 2], ["d", 3]]);
    expect(gradePaper(paper, { a: 0, b: 1, c: 0 }, correct)).toEqual({ correct: 2, total: 4, percent: 50 });
  });

  it("enforces the deadline on the server clock with a short grace period", () => {
    const deadline = new Date("2026-11-06T10:00:00Z");
    expect(isPastDeadline(deadline, new Date("2026-11-06T10:00:10Z"))).toBe(false);
    expect(isPastDeadline(deadline, new Date("2026-11-06T10:00:16Z"))).toBe(true);
  });
});

describe("commerce rules", () => {
  it("counts confirmed seats and active holds, never below zero", () => {
    expect(seatsLeft(20, 10, 4)).toBe(6);
    expect(seatsLeft(5, 5, 2)).toBe(0);
  });

  it("applies early-bird pricing only until the cutoff", () => {
    const until = new Date("2026-11-10T00:00:00Z");
    expect(batchPrice(5000, 4000, until, new Date("2026-11-09T00:00:00Z"))).toEqual({ amount: 4000, isEarlyBird: true });
    expect(batchPrice(5000, 4000, until, new Date("2026-11-11T00:00:00Z"))).toEqual({ amount: 5000, isEarlyBird: false });
    expect(batchPrice(5000, null, null, new Date())).toEqual({ amount: 5000, isEarlyBird: false });
  });

  it("never discounts below zero", () => {
    expect(applyCoupon(1000, { percentOff: 20 })).toEqual({ discount: 200, amount: 800 });
    expect(applyCoupon(1000, { flatOffBdt: 5000 })).toEqual({ discount: 1000, amount: 0 });
    expect(applyCoupon(1000, null)).toEqual({ discount: 0, amount: 1000 });
  });
});

describe("streaks and locale helpers", () => {
  it("counts a streak ending today or yesterday, and resets after a gap", () => {
    expect(activityStreak(["2026-11-04", "2026-11-05", "2026-11-06"], "2026-11-06")).toBe(3);
    expect(activityStreak(["2026-11-04", "2026-11-05"], "2026-11-06")).toBe(2);
    expect(activityStreak(["2026-11-03"], "2026-11-06")).toBe(0);
  });

  it("rolls the day over at midnight in Bangladesh, not UTC", () => {
    expect(dhakaDay(new Date("2026-11-05T18:30:00Z"))).toBe("2026-11-06");
    expect(dhakaMidnight("2026-11-06").toISOString()).toBe("2026-11-05T18:00:00.000Z");
  });

  it("formats taka in both languages", () => {
    expect(formatBdt("en", 12500)).toBe("৳12,500");
    expect(formatBdt("bn", 12500)).toBe("৳১২,৫০০");
  });
});

describe("payment validation", () => {
  const order = { tranId: "HC123", amount: 3000 };
  const good = { status: "VALID", tran_id: "HC123", currency_type: "BDT", currency_amount: "3000.00", amount: "3000.00", risk_level: "0" };

  it("accepts a valid payment, and a repeat validation of it", () => {
    expect(assessValidation(order, good)).toBe("paid");
    expect(assessValidation(order, { ...good, status: "VALIDATED" })).toBe("paid");
  });

  it("rejects failed, missing and forged results", () => {
    expect(assessValidation(order, null)).toBe("rejected");
    expect(assessValidation(order, { ...good, status: "INVALID_TRANSACTION" })).toBe("rejected");
    expect(assessValidation(order, { ...good, tran_id: "SOMEONE-ELSE" })).toBe("rejected");
  });

  it("rejects an underpayment or a different currency", () => {
    expect(assessValidation(order, { ...good, currency_amount: "30.00", amount: "30.00" })).toBe("rejected");
    expect(assessValidation(order, { ...good, currency_type: "USD" })).toBe("rejected");
  });

  it("holds high-risk payments for staff review", () => {
    expect(assessValidation(order, { ...good, risk_level: "1" })).toBe("review");
  });
});

describe("projects and trainer fees", () => {
  const now = new Date("2026-11-07T00:00:00Z");
  const past = new Date("2026-11-01T00:00:00Z");
  const future = new Date("2026-12-01T00:00:00Z");

  it("never shows a negative balance when a client pays in advance", () => {
    expect(projectBalance({ feeBdt: 100_000, paidBdt: 40_000 })).toBe(60_000);
    expect(projectBalance({ feeBdt: 100_000, paidBdt: 120_000 })).toBe(0);
  });

  it("only counts unfinished work with a past date as late", () => {
    expect(isLate({ status: "TODO", dueOn: past }, now)).toBe(true);
    expect(isLate({ status: "DONE", dueOn: past }, now)).toBe(false);
    expect(isLate({ status: "DOING", dueOn: future }, now)).toBe(false);
    expect(isLate({ status: "TODO", dueOn: null }, now)).toBe(false);
  });

  it("adds up task progress", () => {
    expect(taskProgress([{ status: "DONE", dueOn: past }, { status: "TODO", dueOn: past }, { status: "DOING", dueOn: future }], now)).toEqual({ done: 1, total: 3, late: 1 });
  });

  it("puts active work first and finished work last", () => {
    const sorted = sortProjects([
      { id: "done", status: "DONE", dueOn: past },
      { id: "later", status: "ACTIVE", dueOn: future },
      { id: "undated", status: "ACTIVE", dueOn: null },
      { id: "soon", status: "ACTIVE", dueOn: past },
      { id: "planned", status: "PLANNED", dueOn: past },
    ]);
    expect(sorted.map((project) => project.id)).toEqual(["soon", "later", "undated", "planned", "done"]);
  });

  it("splits trainer fees into owed and paid", () => {
    expect(trainerFees([{ feeBdt: 5000, paidAt: past }, { feeBdt: 3000, paidAt: null }, { feeBdt: 2000, paidAt: null }])).toEqual({ owed: 5000, paid: 5000 });
  });
});
