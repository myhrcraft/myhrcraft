import { db } from "@/lib/db";
import { batchPrice } from "@/lib/exam-logic";
import { challengePrice, getSettings } from "@/lib/settings";
import type { ItemType } from "@/generated/prisma/client";

export interface CheckoutItem {
  type: ItemType;
  id: string;
  sessionId?: string;
  title: string;
  titleBn: string;
  price: number;
}

/** Prices always come from the database here, never from the browser. */
export async function resolveCheckoutItem(type: ItemType, id: string, sessionId?: string): Promise<CheckoutItem | null> {
  switch (type) {
    case "COURSE": {
      const course = await db.course.findFirst({ where: { id, published: true } });
      return course && { type, id, title: course.titleEn, titleBn: course.titleBn, price: course.priceBdt };
    }
    case "BATCH": {
      const batch = await db.batch.findFirst({ where: { id, published: true } });
      if (!batch) return null;
      const price = batchPrice(batch.priceBdt, batch.earlyBirdBdt, batch.earlyBirdUntil, new Date());
      return { type, id, title: batch.titleEn, titleBn: batch.titleBn, price: price.amount };
    }
    case "EXAM": {
      const exam = await db.exam.findFirst({ where: { id, published: true } });
      const session = sessionId ? await db.examSession.findFirst({ where: { id: sessionId, examId: id, endsAt: { gt: new Date() } } }) : null;
      return exam && session && { type, id, sessionId, title: exam.titleEn, titleBn: exam.titleBn, price: exam.priceBdt };
    }
    case "CHALLENGE": {
      const settings = await getSettings();
      const price = challengePrice(settings);
      if (price <= 0) return null;
      if (id !== "self") {
        const cohort = await db.challengeCohort.findFirst({ where: { id, startsOn: { gte: new Date(Date.now() - 86_400_000) } } });
        if (!cohort) return null;
      }
      return { type, id, title: "30-Day HR Certification", titleBn: "৩০ দিনের HR সার্টিফিকেশন", price };
    }
  }
}

export async function findCoupon(code: string, itemType: ItemType) {
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon || !coupon.active) return null;
  if (coupon.itemType && coupon.itemType !== itemType) return null;
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return null;
  if (coupon.maxUses !== null && coupon.used >= coupon.maxUses) return null;
  return coupon;
}
