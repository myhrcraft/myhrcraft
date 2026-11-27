import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { formatDate } from "@/lib/i18n";

interface InvoiceOrder {
  invoiceNo: string | null;
  tranId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  company: string | null;
  bin: string | null;
  itemTitle: string;
  subtotal: number;
  discount: number;
  amount: number;
  paidAt: Date | null;
  provider: string;
}

/** PDF standard fonts cannot draw Bangla, so buyer-entered text is reduced to safe characters. */
function latin(value: string): string {
  const cleaned = value.replace(/[^\x20-\x7E]/g, "").trim();
  return cleaned || "-";
}

export async function invoicePdf(order: InvoiceOrder, seller: { bin?: string; address?: string }): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.051, 0.102, 0.075);
  const muted = rgb(0.34, 0.39, 0.36);
  const accent = rgb(0.016, 0.478, 0.259);
  const line = rgb(0.83, 0.86, 0.84);

  const text = (value: string, x: number, y: number, options: { font?: typeof regular; size?: number; color?: typeof ink } = {}) =>
    page.drawText(value, { x, y, font: options.font ?? regular, size: options.size ?? 10.5, color: options.color ?? ink });

  text("MYHRCRAFT", 48, 780, { font: bold, size: 22, color: accent });
  if (seller.address) text(latin(seller.address), 48, 762, { size: 9.5, color: muted });
  if (seller.bin) text(`BIN: ${latin(seller.bin)}`, 48, 748, { size: 9.5, color: muted });

  text("INVOICE", 440, 782, { font: bold, size: 16 });
  text(order.invoiceNo ?? "-", 440, 764, { size: 10 });
  text(order.paidAt ? formatDate("en", order.paidAt) : "-", 440, 750, { size: 10 });

  text("Billed to", 48, 700, { font: bold, color: muted });
  let y = 684;
  const billed = [
    order.buyerName,
    order.company,
    order.bin ? `BIN: ${order.bin}` : null,
    order.buyerEmail,
    order.buyerPhone,
  ].filter(Boolean) as string[];
  for (const row of billed) {
    text(latin(row), 48, y);
    y -= 15;
  }

  y -= 20;
  page.drawLine({ start: { x: 48, y: y + 14 }, end: { x: 547, y: y + 14 }, color: line });
  text("Description", 48, y, { font: bold });
  text("Amount (BDT)", 460, y, { font: bold });
  page.drawLine({ start: { x: 48, y: y - 8 }, end: { x: 547, y: y - 8 }, color: line });
  y -= 26;
  text(latin(order.itemTitle), 48, y);
  text(order.subtotal.toLocaleString("en-US"), 460, y);
  if (order.discount > 0) {
    y -= 18;
    text("Discount", 48, y);
    text(`-${order.discount.toLocaleString("en-US")}`, 460, y);
  }
  y -= 14;
  page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, color: line });
  y -= 20;
  text("Total paid", 48, y, { font: bold, size: 12 });
  text(order.amount.toLocaleString("en-US"), 460, y, { font: bold, size: 12 });

  y -= 40;
  text(`Transaction: ${order.tranId}`, 48, y, { size: 9.5, color: muted });
  text(`Paid through: ${order.provider}`, 48, y - 14, { size: 9.5, color: muted });

  return Buffer.from(await pdf.save());
}
