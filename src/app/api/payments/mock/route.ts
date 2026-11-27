import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fulfilOrder, markUnpaid, mockAllowed } from "@/lib/payments";

// Local stand-in for the gateway. mockAllowed() refuses anything that is not localhost.

const page = (tran: string, title: string, amount: number) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Test payment</title>
<style>body{font:16px system-ui;max-width:28rem;margin:4rem auto;padding:0 1rem}button{font:inherit;padding:.7rem 1.1rem;margin:.25rem .25rem .25rem 0;cursor:pointer}</style></head>
<body><h1>Test payment gateway</h1><p>Local development only. No money moves.</p><p><strong>${title.replace(/[<>&]/g, "")}</strong><br>BDT ${amount}</p>
<form method="post"><input type="hidden" name="tran" value="${tran}">
<button name="result" value="paid">Pay</button><button name="result" value="fail">Fail</button><button name="result" value="cancel">Cancel</button></form></body></html>`;

export async function GET(request: Request) {
  if (!mockAllowed()) return new NextResponse(null, { status: 404 });
  const tran = new URL(request.url).searchParams.get("tran") ?? "";
  const order = await db.order.findUnique({ where: { tranId: tran } });
  if (!order) return new NextResponse("Unknown order", { status: 404 });
  return new NextResponse(page(order.tranId, order.itemTitle, order.amount), { headers: { "content-type": "text/html; charset=utf-8" } });
}

export async function POST(request: Request) {
  if (!mockAllowed()) return new NextResponse(null, { status: 404 });
  const form = await request.formData();
  const tran = String(form.get("tran"));
  const result = String(form.get("result"));
  const order = await db.order.findUnique({ where: { tranId: tran } });
  if (!order) return new NextResponse("Unknown order", { status: 404 });
  if (result === "paid") await fulfilOrder(order.id, { providerRef: "mock", bankTranId: "mock" });
  else await markUnpaid(tran, result === "cancel" ? "CANCELLED" : "FAILED");
  return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/${order.locale}/checkout/result?tran=${tran}`, 303);
}
