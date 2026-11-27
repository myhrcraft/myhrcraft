import { approveHeldPaymentAction, resolveRefundAction, saveCouponAction, toggleCouponAction } from "@/actions/admin";
import { PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Orders and refunds" };

export default async function OrdersAdmin() {
  const me = await requirePermission("orders.view");
  const canConfirm = can(me.role, "payments.confirm");
  const canRefund = can(me.role, "refunds.decide");
  const canCoupons = can(me.role, "coupons.manage");
  const [orders, held, refunds, coupons] = await Promise.all([
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    db.order.findMany({ where: { status: "REVIEW" }, orderBy: { createdAt: "asc" } }),
    db.refundRequest.findMany({ where: { status: "REQUESTED" }, include: { order: true, user: { select: { name: true } } }, orderBy: { createdAt: "asc" } }),
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Orders and refunds" />

      {canConfirm && held.length > 0 && (
        <Panel title="Payments held for review">
          <p className="mb-3 text-sm text-muted">The gateway flagged these as high risk. Check the buyer's identity, then release access.</p>
          <ul className="divide-y divide-line">
            {held.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span>{order.buyerName}, {order.itemTitle}, {formatBdt("en", order.amount)}</span>
                <form action={approveHeldPaymentAction}>
                  <input type="hidden" name="id" value={order.id} />
                  <SubmitButton className="btn btn-primary btn-sm">Approve and deliver</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {canRefund && refunds.length > 0 && (
        <Panel title="Refund requests">
          <p className="mb-3 text-sm text-muted">Approving marks the order as refunded here. Send the money back in the SSLCommerz merchant panel as well, and remove access if needed.</p>
          <ul className="space-y-4">
            {refunds.map((refund) => (
              <li key={refund.id} className="border border-line p-3">
                <p className="font-semibold">{refund.user.name}, {refund.order.itemTitle}, {formatBdt("en", refund.order.amount)}</p>
                <p className="mt-1">{refund.reason}</p>
                <form action={resolveRefundAction} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={refund.id} />
                  <div className="min-w-56 flex-1"><TextField id={`note-${refund.id}`} name="note" label="Note" /></div>
                  <button name="decision" value="approve" className="btn btn-primary btn-sm">Approve</button>
                  <button name="decision" value="reject" className="btn btn-secondary btn-sm">Decline</button>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {canCoupons && <Panel title="Coupons">
        <form action={saveCouponAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <TextField name="code" label="Code" required autoCapitalize="characters" />
          <TextField name="percentOff" type="number" min={1} max={100} label="Percent off" />
          <TextField name="flatOffBdt" type="number" min={1} label="Or flat BDT off" />
          <TextField name="maxUses" type="number" min={1} label="Max uses" />
          <TextField name="expiresAt" type="datetime-local" label="Expires" />
          <SelectField name="itemType" label="Applies to" placeholder="Everything" options={[{ value: "COURSE", label: "Courses" }, { value: "BATCH", label: "Offline batches" }, { value: "EXAM", label: "Exams" }, { value: "CHALLENGE", label: "30-Day program" }]} />
          <TextField name="company" label="Company, for group codes" />
          <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Create coupon</SubmitButton>
        </form>
        <ul className="mt-4 divide-y divide-line">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-[0.9375rem]">
              <span>
                <code className="font-semibold">{coupon.code}</code>{" "}
                {coupon.percentOff ? `${coupon.percentOff}% off` : `BDT ${coupon.flatOffBdt} off`}, used {coupon.used}{coupon.maxUses ? ` of ${coupon.maxUses}` : ""}
                {coupon.company ? `, ${coupon.company}` : ""}
              </span>
              <form action={toggleCouponAction}>
                <input type="hidden" name="id" value={coupon.id} />
                <input type="hidden" name="active" value={String(!coupon.active)} />
                <button type="submit" className="btn btn-secondary btn-sm">{coupon.active ? "Turn off" : "Turn on"}</button>
              </form>
            </li>
          ))}
        </ul>
      </Panel>}

      <Panel title="Recent orders">
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Date</th><th>Buyer</th><th>Item</th><th>Amount</th><th>Status</th><th>Invoice</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="whitespace-nowrap">{formatDate("en", order.createdAt)}</td>
                  <td>{order.buyerName}<span className="block text-muted">{order.buyerPhone}</span></td>
                  <td>{order.itemTitle}</td>
                  <td>{formatBdt("en", order.amount)}</td>
                  <td><span className={`tag ${order.status === "PAID" ? "tag-accent" : ""}`}>{order.status}</span></td>
                  <td>{order.status === "PAID" && <a className="link" href={`/api/invoices/${order.tranId}`}>{order.invoiceNo}</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
