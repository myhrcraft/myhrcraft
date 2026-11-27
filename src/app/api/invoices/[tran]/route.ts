import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { invoicePdf } from "@/lib/invoice";
import { getSettings } from "@/lib/settings";

// The transaction ID is long and unguessable, which lets guest buyers download their invoice too.
export async function GET(_request: Request, { params }: { params: Promise<{ tran: string }> }) {
  const { tran } = await params;
  const order = await db.order.findUnique({ where: { tranId: tran } });
  if (!order || order.status !== "PAID") return new NextResponse("Not found", { status: 404 });
  const settings = await getSettings();
  const pdf = await invoicePdf(order, { bin: settings.sellerBin, address: settings.addressEn });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${order.invoiceNo ?? order.tranId}.pdf"`,
    },
  });
}
