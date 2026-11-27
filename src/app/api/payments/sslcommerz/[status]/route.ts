import { NextResponse } from "next/server";
import { markUnpaid, settleFromGateway } from "@/lib/payments";

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * SSLCommerz posts here twice for each payment: the buyer's browser after paying, and a
 * server-to-server IPN. Both go through the same idempotent settlement, so order does not matter.
 */
export async function POST(request: Request, { params }: { params: Promise<{ status: string }> }) {
  const { status } = await params;
  const form = await request.formData();
  const tranId = String(form.get("tran_id") ?? "");
  const valId = form.get("val_id") ? String(form.get("val_id")) : undefined;
  const reported = String(form.get("status") ?? "");

  if (!tranId) return NextResponse.json({ error: "missing tran_id" }, { status: 400 });

  let order;
  if (status === "success" || (status === "ipn" && (reported === "VALID" || reported === "VALIDATED"))) {
    order = await settleFromGateway(tranId, valId);
  } else if (status === "cancel" || (status === "ipn" && reported === "CANCELLED")) {
    order = await markUnpaid(tranId, "CANCELLED");
  } else if (status === "fail" || status === "ipn") {
    order = await markUnpaid(tranId, "FAILED");
  } else {
    return NextResponse.json({ error: "unknown callback" }, { status: 404 });
  }

  if (status === "ipn") return NextResponse.json({ received: true });
  const locale = order?.locale ?? "en";
  return NextResponse.redirect(`${siteUrl()}/${locale}/checkout/result?tran=${encodeURIComponent(tranId)}`, 303);
}
