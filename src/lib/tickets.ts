import QRCode from "qrcode";

/** The QR opens the staff check-in page, so any team phone camera can scan tickets at the door. */
export function checkInUrl(token: string): string {
  return `${process.env.NEXT_PUBLIC_SITE_URL}/admin/check-in/${token}`;
}

export function ticketQrPng(token: string): Promise<Buffer> {
  return QRCode.toBuffer(checkInUrl(token), { width: 480, margin: 2, errorCorrectionLevel: "M" });
}

export function ticketQrSvg(token: string): Promise<string> {
  return QRCode.toString(checkInUrl(token), { type: "svg", margin: 1, errorCorrectionLevel: "M" });
}
