import { requestRefundAction } from "@/actions/commerce";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatBdt, formatDate, resolveLocale } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

const COPY = {
  en: {
    title: "My orders",
    none: "You have no orders yet.",
    invoice: "Download invoice",
    refund: "Request a refund",
    reason: "Why are you asking for a refund?",
    send: "Send request",
    status: { PENDING: "Awaiting payment", PAID: "Paid", REVIEW: "Under review", FAILED: "Failed", CANCELLED: "Cancelled", REFUNDED: "Refunded" },
    refundStatus: { REQUESTED: "Refund requested", APPROVED: "Refund approved", REJECTED: "Refund declined" },
  },
  bn: {
    title: "আমার অর্ডার",
    none: "আপনার এখনো কোনো অর্ডার নেই।",
    invoice: "ইনভয়েস ডাউনলোড করুন",
    refund: "রিফান্ডের অনুরোধ করুন",
    reason: "কেন রিফান্ড চাইছেন?",
    send: "অনুরোধ পাঠান",
    status: { PENDING: "পেমেন্টের অপেক্ষায়", PAID: "পরিশোধিত", REVIEW: "পর্যালোচনাধীন", FAILED: "ব্যর্থ", CANCELLED: "বাতিল", REFUNDED: "রিফান্ড হয়েছে" },
    refundStatus: { REQUESTED: "রিফান্ডের অনুরোধ করা হয়েছে", APPROVED: "রিফান্ড অনুমোদিত", REJECTED: "রিফান্ড প্রত্যাখ্যাত" },
  },
};

export default async function MyOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/orders`);
  const c = COPY[locale];
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { refund: true } });
  return (
    <div className="max-w-3xl">
      <h1 className="section-title">{c.title}</h1>
      {orders.length === 0 ? (
        <p className="mt-4 text-muted">{c.none}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-56">
                  <h2 className="font-semibold">{order.itemTitle}</h2>
                  <p className="text-sm text-muted">{formatDate(locale, order.createdAt)}</p>
                </div>
                <div className="text-end">
                  <p className="font-semibold">{formatBdt(locale, order.amount)}</p>
                  <p className={`tag mt-1 ${order.status === "PAID" ? "tag-accent" : ""}`}>{c.status[order.status]}</p>
                </div>
              </div>
              {order.status === "PAID" && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  <a href={`/api/invoices/${order.tranId}`} className="link">{c.invoice}</a>
                  {order.refund ? (
                    <span className="tag">{c.refundStatus[order.refund.status]}</span>
                  ) : (
                    <details>
                      <summary className="cursor-pointer font-semibold text-muted">{c.refund}</summary>
                      <form action={requestRefundAction} className="mt-2 grid max-w-md gap-2">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="locale" value={locale} />
                        <label htmlFor={`reason-${order.id}`} className="label">{c.reason}</label>
                        <textarea id={`reason-${order.id}`} name="reason" className="input" required minLength={3} maxLength={1000} />
                        <SubmitButton className="btn btn-secondary btn-sm justify-self-start">{c.send}</SubmitButton>
                      </form>
                    </details>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
