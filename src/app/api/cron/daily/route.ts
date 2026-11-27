import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { CURRICULUM } from "@/content/curriculum";
import { chipState, currentDay, type ChipRecord } from "@/lib/challenge-logic";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { pruneRateLimits } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!expected || expected.length < 16) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(`Bearer ${expected}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Vercel Cron calls GET with "Authorization: Bearer <CRON_SECRET>" (see vercel.json); a server timer may POST.
export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}

/** Run once a morning: sends each active learner today's chip and clears old rate-limit counters. */
async function run(request: Request) {
  if (!authorized(request)) return new NextResponse(null, { status: 401 });
  const pruned = await pruneRateLimits().catch(() => 0);

  const now = new Date();
  const enrollments = await db.challengeEnrollment.findMany({
    where: { finishedAt: null, startsOn: { lte: now } },
    include: { user: { select: { email: true, name: true } }, chips: true },
  });

  let sent = 0;
  for (const enrollment of enrollments) {
    const day = currentDay(enrollment.startsOn, now);
    const item = CURRICULUM.find((entry) => entry.day === day);
    if (!item) continue;
    const records = new Map<number, ChipRecord>(enrollment.chips.map((chip) => [chip.day, chip]));
    if (chipState(day, enrollment.startsOn, now, records) !== "open") continue;
    const delivered = await sendEmail({
      to: enrollment.user.email,
      subject: `Day ${day}: ${item.title.en}`,
      text: `Hello ${enrollment.user.name},\n\nToday's chip is open: ${item.title.en}.\n${item.task.en}\n\nOpen it here: ${process.env.NEXT_PUBLIC_SITE_URL}/en/dashboard/challenge/${day}`,
    });
    if (delivered) sent++;
  }
  return NextResponse.json({ checked: enrollments.length, sent, pruned });
}
