import { CheckCircle, HourglassMedium, XCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatBdt, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Payment result", robots: { index: false, follow: false } };

const COPY = {
  en: {
    paid: "Payment received. Thank you.",
    paidBody: "A confirmation is on its way to your email.",
    pending: "We are confirming your payment",
    pendingBody: "This usually takes under a minute. Refresh this page to check again. You will not be charged twice.",
    review: "Your payment is being reviewed",
    reviewBody: "Your payment came through, and our team needs to check it before access opens. We will contact you shortly.",
    failed: "Your payment did not go through",
    failedBody: "No money was taken. You can try again.",
    invoice: "Download invoice",
    tran: "Transaction ID",
    total: "Amount",
    retry: "Try again",
    go: { COURSE: "Start learning", CHALLENGE: "Open my 30 days", EXAM: "See my exam slot", BATCH: "Open my QR ticket" },
    refreshing: "Refresh",
  },
  bn: {
    paid: "পেমেন্ট পেয়েছি। ধন্যবাদ।",
    paidBody: "আপনার ইমেইলে একটি নিশ্চিতকরণ পাঠানো হচ্ছে।",
    pending: "আপনার পেমেন্ট নিশ্চিত করা হচ্ছে",
    pendingBody: "সাধারণত এক মিনিটের কম সময় লাগে। আবার দেখতে পেজটি রিফ্রেশ করুন। দুইবার টাকা কাটা হবে না।",
    review: "আপনার পেমেন্ট পর্যালোচনা করা হচ্ছে",
    reviewBody: "পেমেন্ট এসেছে, অ্যাক্সেস চালুর আগে আমাদের টিম একবার যাচাই করবে। আমরা শিগগিরই যোগাযোগ করব।",
    failed: "আপনার পেমেন্ট সম্পন্ন হয়নি",
    failedBody: "কোনো টাকা কাটা হয়নি। আবার চেষ্টা করতে পারেন।",
    invoice: "ইনভয়েস ডাউনলোড করুন",
    tran: "ট্রানজ্যাকশন আইডি",
    total: "পরিমাণ",
    retry: "আবার চেষ্টা করুন",
    go: { COURSE: "শেখা শুরু করুন", CHALLENGE: "আমার ৩০ দিন খুলুন", EXAM: "আমার পরীক্ষার সময় দেখুন", BATCH: "আমার QR টিকিট খুলুন" },
    refreshing: "রিফ্রেশ করুন",
  },
};

export default async function CheckoutResult({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tran?: string }> }) {
  const locale = await resolveLocale(params);
  const { tran } = await searchParams;
  if (!tran) notFound();
  const order = await db.order.findUnique({ where: { tranId: tran } });
  if (!order) notFound();
  const c = COPY[locale];

  const registration = order.itemType === "BATCH" ? await db.registration.findUnique({ where: { orderId: order.id } }) : null;
  const next = {
    COURSE: `/${locale}/dashboard/courses`,
    CHALLENGE: `/${locale}/dashboard/challenge`,
    EXAM: `/${locale}/dashboard/exams`,
    BATCH: registration ? `/${locale}/ticket/${registration.ticketToken}` : `/${locale}/offline-courses`,
  }[order.itemType];

  const isUnpaid = order.status === "FAILED" || order.status === "CANCELLED";
  const retryHref = `/${locale}/checkout?type=${order.itemType}&id=${order.itemId}`;
  return (
    <div className="wrap section narrow">
      {order.status === "PAID" && (
        <>
          <CheckCircle size={44} className="text-accent" aria-hidden />
          <h1 className="mt-3 text-3xl md:text-4xl">{c.paid}</h1>
          <p className="lede mt-2">{c.paidBody}</p>
        </>
      )}
      {order.status === "PENDING" && (
        <>
          <HourglassMedium size={44} className="text-muted" aria-hidden />
          <h1 className="mt-3 text-3xl md:text-4xl">{c.pending}</h1>
          <p className="lede mt-2">{c.pendingBody}</p>
        </>
      )}
      {order.status === "REVIEW" && (
        <>
          <HourglassMedium size={44} className="text-warn" aria-hidden />
          <h1 className="mt-3 text-3xl md:text-4xl">{c.review}</h1>
          <p className="lede mt-2">{c.reviewBody}</p>
        </>
      )}
      {isUnpaid && (
        <>
          <XCircle size={44} className="text-warn" aria-hidden />
          <h1 className="mt-3 text-3xl md:text-4xl">{c.failed}</h1>
          <p className="lede mt-2">{c.failedBody}</p>
        </>
      )}

      <dl className="mt-6 space-y-1 text-[0.9375rem]">
        <div className="flex flex-wrap gap-2"><dt className="text-muted">{c.total}:</dt><dd className="font-medium">{formatBdt(locale, order.amount)}</dd></div>
        <div className="flex flex-wrap gap-2"><dt className="text-muted">{c.tran}:</dt><dd className="font-medium break-all">{order.tranId}</dd></div>
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        {order.status === "PAID" && <Link href={next} className="btn btn-primary">{c.go[order.itemType]}</Link>}
        {order.status === "PAID" && <a href={`/api/invoices/${order.tranId}`} className="btn btn-secondary">{c.invoice}</a>}
        {isUnpaid && <Link href={retryHref} className="btn btn-primary">{c.retry}</Link>}
        {order.status === "PENDING" && <Link href={`/${locale}/checkout/result?tran=${order.tranId}`} className="btn btn-secondary">{c.refreshing}</Link>}
      </div>
    </div>
  );
}
