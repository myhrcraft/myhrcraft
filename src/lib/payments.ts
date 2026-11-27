import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { sendEmail, notifyTeam } from "@/lib/email";
import { dhakaDay } from "@/lib/i18n";
import { assessValidation, type GatewayValidation } from "@/lib/payment-logic";
import { ticketQrPng } from "@/lib/tickets";
import type { Order } from "@/generated/prisma/client";

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const sandbox = () => process.env.SSLCOMMERZ_SANDBOX !== "false";
const gatewayBase = () => (sandbox() ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com");

/**
 * 30 characters, the gateway's limit: "HC", the time, then 20 random hex digits (80 bits). The ID also
 * unlocks a guest's invoice, so the random part must be long enough that nobody can guess another one.
 */
export function newTranId(): string {
  const random = randomBytes(10).toString("hex").toUpperCase();
  return `HC${Date.now().toString(36).toUpperCase()}${random}`.slice(0, 30);
}

export function paymentProvider(): "sslcommerz" | "mock" {
  return process.env.PAYMENT_PROVIDER === "sslcommerz" ? "sslcommerz" : "mock";
}

/** The mock gateway can only ever run on localhost, whatever the environment says. */
export function mockAllowed(): boolean {
  return paymentProvider() === "mock" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(siteUrl());
}

/** Starts a gateway session and returns the URL to send the buyer to. */
export async function createPaymentUrl(order: Order): Promise<string> {
  if (paymentProvider() === "mock") {
    if (!mockAllowed()) throw new Error("Mock payments are disabled outside localhost");
    return `${siteUrl()}/api/payments/mock?tran=${order.tranId}`;
  }

  const callback = (status: string) => `${siteUrl()}/api/payments/sslcommerz/${status}`;
  const body = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID ?? "",
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD ?? "",
    total_amount: order.amount.toFixed(2),
    currency: "BDT",
    tran_id: order.tranId,
    success_url: callback("success"),
    fail_url: callback("fail"),
    cancel_url: callback("cancel"),
    ipn_url: callback("ipn"),
    cus_name: order.buyerName,
    cus_email: order.buyerEmail,
    cus_phone: order.buyerPhone,
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    shipping_method: "NO",
    product_name: order.itemTitle.slice(0, 255),
    product_category: "Education",
    product_profile: "non-physical-goods",
  });

  const response = await fetch(`${gatewayBase()}/gwprocess/v4/api.php`, { method: "POST", body });
  const data = (await response.json()) as { status?: string; GatewayPageURL?: string; failedreason?: string };
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    throw new Error(`SSLCommerz session failed: ${data.failedreason ?? "unknown reason"}`);
  }
  return data.GatewayPageURL;
}

/** Never trust a callback alone. Every result is re-checked with the gateway's validation API. */
export async function validateWithGateway(valId: string): Promise<GatewayValidation | null> {
  const params = new URLSearchParams({
    val_id: valId,
    store_id: process.env.SSLCOMMERZ_STORE_ID ?? "",
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD ?? "",
    format: "json",
  });
  const response = await fetch(`${gatewayBase()}/validator/api/validationserverAPI.php?${params}`);
  if (!response.ok) return null;
  return (await response.json()) as GatewayValidation;
}

/** Handles a success redirect or an IPN. Both can arrive for one payment, in either order. */
export async function settleFromGateway(tranId: string, valId: string | undefined): Promise<Order | null> {
  const order = await db.order.findUnique({ where: { tranId } });
  if (!order) return null;
  if (order.status === "PAID" || !valId) return order;

  const validation = await validateWithGateway(valId);
  const outcome = assessValidation(order, validation);
  if (outcome === "rejected") {
    console.warn(`[payment] rejected validation for ${tranId}: status=${validation?.status}`);
    return order;
  }
  if (outcome === "review") {
    await db.order.update({
      where: { id: order.id },
      data: { status: "REVIEW", providerRef: valId, bankTranId: validation?.bank_tran_id },
    });
    await notifyTeam("Payment held for review", `Order ${order.tranId} was flagged high risk by the gateway. Check it in the admin panel.`);
    return db.order.findUnique({ where: { id: order.id } });
  }
  await fulfilOrder(order.id, { providerRef: valId, bankTranId: validation?.bank_tran_id });
  return db.order.findUnique({ where: { id: order.id } });
}

export async function markUnpaid(tranId: string, status: "FAILED" | "CANCELLED"): Promise<Order | null> {
  // Only a still-pending order can fail; a late cancel must not undo a successful payment.
  await db.order.updateMany({ where: { tranId, status: "PENDING" }, data: { status } });
  const order = await db.order.findUnique({ where: { tranId } });
  if (order?.status === status && order.itemType === "BATCH") {
    await db.registration.updateMany({ where: { orderId: order.id, status: "PENDING" }, data: { status: "CANCELLED" } });
  }
  if (order?.status === status && order.itemType === "EXAM") {
    await db.examBooking.updateMany({ where: { orderId: order.id, status: "PENDING" }, data: { status: "CANCELLED" } });
  }
  return order;
}

async function nextInvoiceNo(tx: Pick<typeof db, "order" | "$executeRaw">): Promise<string> {
  const year = dhakaDay().slice(0, 4);
  // The advisory lock keeps invoice numbers sequential under concurrent payments.
  // $executeRaw because the function returns void, which $queryRaw cannot read back.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;
  const count = await tx.order.count({ where: { invoiceNo: { startsWith: `INV-${year}-` } } });
  return `INV-${year}-${String(count + 1).padStart(6, "0")}`;
}

/** Idempotent: the conditional update means only the first caller delivers anything. */
export async function fulfilOrder(orderId: string, ref: { providerRef?: string; bankTranId?: string } = {}): Promise<void> {
  const delivered = await db.$transaction(async (tx) => {
    const invoiceNo = await nextInvoiceNo(tx);
    const claimed = await tx.order.updateMany({
      where: { id: orderId, status: { in: ["PENDING", "FAILED", "CANCELLED", "REVIEW"] } },
      data: { status: "PAID", paidAt: new Date(), invoiceNo, providerRef: ref.providerRef, bankTranId: ref.bankTranId },
    });
    if (claimed.count === 0) return null;

    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.couponId) await tx.coupon.update({ where: { id: order.couponId }, data: { used: { increment: 1 } } });

    switch (order.itemType) {
      case "COURSE":
        if (order.userId) {
          await tx.enrollment.upsert({
            where: { userId_courseId: { userId: order.userId, courseId: order.itemId } },
            create: { userId: order.userId, courseId: order.itemId, orderId: order.id },
            update: {},
          });
        }
        break;
      case "BATCH":
        await tx.registration.updateMany({ where: { orderId: order.id }, data: { status: "CONFIRMED" } });
        break;
      case "EXAM":
        await tx.examBooking.updateMany({ where: { orderId: order.id }, data: { status: "CONFIRMED" } });
        break;
      case "CHALLENGE":
        if (order.userId) {
          const cohort = order.itemId === "self" ? null : await tx.challengeCohort.findUnique({ where: { id: order.itemId } });
          const startsOn = cohort?.startsOn ?? new Date(`${dhakaDay()}T00:00:00+06:00`);
          await tx.challengeEnrollment.upsert({
            where: { userId: order.userId },
            create: { userId: order.userId, cohortId: cohort?.id, startsOn, orderId: order.id },
            update: {},
          });
        }
        break;
    }
    return order;
  });

  if (delivered) await sendPurchaseEmail(delivered);
}

async function sendPurchaseEmail(order: Order) {
  const base = `${siteUrl()}/${order.locale}`;
  const lines = [`Hello ${order.buyerName},`, "", `We received your payment of BDT ${order.amount} for ${order.itemTitle}.`];
  const attachments = [];

  if (order.itemType === "BATCH") {
    const registration = await db.registration.findUnique({ where: { orderId: order.id }, include: { batch: true } });
    if (registration) {
      lines.push("", `Your seat is confirmed. Venue: ${registration.batch.venueEn}, ${registration.batch.venueAddress}.`);
      lines.push(`Show the attached QR ticket at the door, or open ${base}/ticket/${registration.ticketToken}`);
      attachments.push({
        filename: "hrcraft-ticket.png",
        content: await ticketQrPng(registration.ticketToken),
        contentType: "image/png",
      });
    }
  } else if (order.itemType === "COURSE") {
    lines.push("", `Start learning: ${base}/dashboard`);
  } else if (order.itemType === "CHALLENGE") {
    lines.push("", `Your 30 days are ready: ${base}/dashboard/challenge`);
  } else {
    lines.push("", `Your exam slot is confirmed. See it here: ${base}/dashboard/exams`);
  }
  lines.push("", `Invoice: ${order.invoiceNo}`, `Download it from ${base}/checkout/result?tran=${order.tranId}`);

  await sendEmail({ to: order.buyerEmail, subject: `Payment received: ${order.itemTitle}`, text: lines.join("\n"), attachments });
  await notifyTeam(`New payment: BDT ${order.amount}`, `${order.buyerName} paid BDT ${order.amount} for ${order.itemTitle} (${order.tranId}).`);
}
