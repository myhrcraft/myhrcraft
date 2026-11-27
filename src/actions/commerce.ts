"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { applyCoupon, seatsLeft } from "@/lib/exam-logic";
import { isLocale, type Locale } from "@/lib/i18n";
import { createPaymentUrl, fulfilOrder, newTranId, paymentProvider } from "@/lib/payments";
import { holdCutoff } from "@/lib/queries";
import { findCoupon, resolveCheckoutItem } from "@/lib/checkout";
import { isRateLimited } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";
import type { ItemType } from "@/generated/prisma/client";

const GUEST_ALLOWED: ItemType[] = ["BATCH"];

export async function checkCouponAction(code: string, itemType: ItemType, subtotal: number) {
  // Arguments arrive as JSON from the browser, so check their types before they reach a query.
  if (typeof code !== "string" || code.length > 40 || typeof itemType !== "string" || !Number.isFinite(subtotal) || subtotal < 0) return null;
  if (await isRateLimited("coupon", 15)) return null;
  const coupon = await findCoupon(code, itemType);
  if (!coupon) return null;
  return applyCoupon(subtotal, coupon);
}

const checkoutSchema = z.object({
  locale: z.string(),
  type: z.enum(["COURSE", "BATCH", "EXAM", "CHALLENGE"]),
  id: z.string().min(1),
  sessionId: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  email: z.email(),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,19}$/),
  company: z.string().trim().max(160).optional(),
  bin: z.string().trim().max(40).optional(),
  coupon: z.string().trim().max(40).optional(),
});

export interface CheckoutState {
  error?: string;
}

export async function createOrderAction(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const rawLocale = String(form.get("locale") ?? "en");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const bn = locale === "bn";
  const t = (en: string, bnText: string) => (bn ? bnText : en);

  if (await isRateLimited("checkout", 12)) return { error: t("Too many attempts. Please wait a minute.", "অনেকবার চেষ্টা হয়েছে। এক মিনিট অপেক্ষা করুন।") };

  const parsed = checkoutSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: t("Please check your name, email and phone number.", "আপনার নাম, ইমেইল ও ফোন নম্বর দেখে নিন।") };
  const input = parsed.data;

  const user = await getSessionUser();
  if (!user && !GUEST_ALLOWED.includes(input.type)) {
    redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/checkout?type=${input.type}&id=${input.id}${input.sessionId ? `&session=${input.sessionId}` : ""}`)}`);
  }

  const item = await resolveCheckoutItem(input.type, input.id, input.sessionId);
  if (!item) return { error: t("This item is no longer available.", "এটি আর পাওয়া যাচ্ছে না।") };

  if (user && input.type === "COURSE") {
    const enrolled = await db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: input.id } } });
    if (enrolled) redirect(`/${locale}/dashboard/courses`);
  }
  if (user && input.type === "CHALLENGE") {
    const enrolled = await db.challengeEnrollment.findUnique({ where: { userId: user.id } });
    if (enrolled) redirect(`/${locale}/dashboard/challenge`);
  }

  let coupon = null;
  if (input.coupon) {
    coupon = await findCoupon(input.coupon, input.type);
    if (!coupon) return { error: t("That coupon code is not valid.", "এই কুপন কোডটি সঠিক নয়।") };
  }
  const { discount, amount } = applyCoupon(item.price, coupon);

  const order = await db.$transaction(async (tx) => {
    // Row locks stop two buyers from taking the last seat at the same moment.
    if (input.type === "BATCH") {
      const [locked] = await tx.$queryRaw<{ seats: number }[]>`SELECT seats FROM "Batch" WHERE id = ${input.id} FOR UPDATE`;
      const [confirmed, holds] = await Promise.all([
        tx.registration.count({ where: { batchId: input.id, status: "CONFIRMED" } }),
        tx.registration.count({ where: { batchId: input.id, status: "PENDING", createdAt: { gte: holdCutoff() } } }),
      ]);
      if (seatsLeft(locked.seats, confirmed, holds) === 0) return null;
    }
    if (input.type === "EXAM" && input.sessionId) {
      const [locked] = await tx.$queryRaw<{ seats: number }[]>`SELECT seats FROM "ExamSession" WHERE id = ${input.sessionId} FOR UPDATE`;
      const [confirmed, holds] = await Promise.all([
        tx.examBooking.count({ where: { sessionId: input.sessionId, status: { in: ["CONFIRMED", "USED"] } } }),
        tx.examBooking.count({ where: { sessionId: input.sessionId, status: "PENDING", createdAt: { gte: holdCutoff() } } }),
      ]);
      if (seatsLeft(locked.seats, confirmed, holds) === 0) return null;
    }

    const created = await tx.order.create({
      data: {
        tranId: newTranId(),
        userId: user?.id,
        buyerName: input.name,
        buyerEmail: input.email,
        buyerPhone: input.phone,
        company: input.company || null,
        bin: input.bin || null,
        itemType: input.type,
        itemId: input.id,
        itemTitle: item.title,
        subtotal: item.price,
        discount,
        amount,
        couponId: coupon?.id,
        provider: paymentProvider(),
        locale,
      },
    });
    if (input.type === "BATCH") {
      await tx.registration.create({
        data: {
          batchId: input.id,
          userId: user?.id,
          name: input.name,
          phone: input.phone,
          email: input.email,
          company: input.company || null,
          orderId: created.id,
          ticketToken: randomUUID(),
        },
      });
    }
    if (input.type === "EXAM" && input.sessionId && user) {
      await tx.examBooking.create({ data: { userId: user.id, examId: input.id, sessionId: input.sessionId, orderId: created.id } });
    }
    return created;
  });

  if (!order) return { error: t("Sorry, the last seat has just been taken.", "দুঃখিত, শেষ আসনটি এইমাত্র নেওয়া হয়েছে।") };

  // A 100% coupon has nothing to collect, and the gateway rejects amounts under BDT 10.
  if (order.amount === 0) {
    await fulfilOrder(order.id);
    redirect(`/${locale}/checkout/result?tran=${order.tranId}`);
  }

  let paymentUrl: string;
  try {
    paymentUrl = await createPaymentUrl(order);
  } catch (error) {
    console.error("[checkout] gateway error", error);
    await db.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
    return { error: t("The payment gateway did not respond. Please try again.", "পেমেন্ট গেটওয়ে সাড়া দেয়নি। আবার চেষ্টা করুন।") };
  }
  redirect(paymentUrl);
}

export async function requestRefundAction(form: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const orderId = String(form.get("orderId") ?? "");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 1000);
  const locale = String(form.get("locale") ?? "en");
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id, status: "PAID" } });
  if (order && reason.length >= 3) {
    await db.refundRequest.upsert({
      where: { orderId },
      create: { orderId, userId: user.id, reason },
      update: {},
    });
  }
  redirect(`/${locale}/dashboard/orders`);
}
