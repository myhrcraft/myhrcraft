import { randomInt } from "node:crypto";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { awardBadge } from "@/lib/points";
import { dhakaDay, formatDate } from "@/lib/i18n";

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const INK = rgb(0.051, 0.102, 0.075);
const MUTED = rgb(0.337, 0.396, 0.361);
const ACCENT = rgb(0.078, 0.78, 0.42);

/** The collar Y from components/logo.tsx, on its 80x100 box. */
const COLLAR_Y = ["M2 0H25L40 37L31 47L12 55Z", "M78 0H55L40 37L49 47L68 55Z", "M31 50H49L46.5 61H33.5Z", "M32.5 64H47.5L53 87L40 100L27 87Z"];

export function newCertificateCode(now = new Date()): string {
  const random = Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `HC-${dhakaDay(now).slice(0, 4)}-${random}`;
}

/** Standard PDF fonts cover Latin only, so certificate names must be in English letters. */
export function isPdfSafeName(name: string): boolean {
  return /^[\p{Script=Latin}\s.'-]+$/u.test(name.trim()) && name.trim().length >= 2;
}

export function verifyUrl(code: string, locale = "en"): string {
  return `${process.env.NEXT_PUBLIC_SITE_URL}/${locale}/verify/${code}`;
}

/** Left edge of the content, to the right of the green band. */
const LEFT = 80;

function line(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = INK) {
  page.drawText(text, { x: LEFT, y, font, size, color });
}

export async function certificatePdf(cert: {
  code: string;
  holderName: string;
  title: string;
  competencies: string[];
  grade: string | null;
  issuedAt: Date;
}): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${cert.title}: ${cert.holderName}`);
  pdf.setAuthor("MYHRCRAFT");
  const page = pdf.addPage([842, 595]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Green band with the collar-Y mark. components/certificate-showcase.tsx shows this layout on the site.
  page.drawRectangle({ x: 0, y: 0, width: 44, height: 595, color: ACCENT });
  for (const path of COLLAR_Y) page.drawSvgPath(path, { x: 10.8, y: 570, scale: 0.28, color: INK });

  line(page, "MYHRCRAFT", 530, bold, 26);
  const label = "CERTIFICATE";
  page.drawText(label, { x: 802 - bold.widthOfTextAtSize(label, 11), y: 536, font: bold, size: 11, color: MUTED });
  line(page, "This certifies that", 462, regular, 14, MUTED);
  line(page, cert.holderName, 412, regular, cert.holderName.length > 30 ? 28 : 42);
  line(page, "has met the assessment standard for", 376, regular, 14, MUTED);
  line(page, cert.title, 342, bold, 24);
  if (cert.grade) line(page, `Grade: ${cert.grade}`, 318, regular, 13);

  if (cert.competencies.length) {
    line(page, "Competencies assessed", 278, bold, 11, MUTED);
    cert.competencies.slice(0, 6).forEach((competency, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      page.drawText(competency, {
        x: column === 0 ? LEFT : 420,
        y: 254 - row * 22,
        font: regular,
        size: 13,
        color: INK,
      });
    });
  }

  page.drawLine({ start: { x: LEFT, y: 164 }, end: { x: 802, y: 164 }, thickness: 0.75, color: rgb(0.886, 0.91, 0.894) });
  const url = verifyUrl(cert.code);
  const qr = await QRCode.toBuffer(url, { width: 240, margin: 0, errorCorrectionLevel: "M" });
  const image = await pdf.embedPng(qr);
  page.drawImage(image, { x: 692, y: 40, width: 110, height: 110 });

  line(page, `Certificate ID: ${cert.code}`, 122, bold, 13);
  line(page, `Issued: ${formatDate("en", cert.issuedAt)}`, 100, regular, 13);
  line(page, `Verify at ${url}`, 78, regular, 10, MUTED);

  return Buffer.from(await pdf.save());
}

/** Idempotent: re-running for the same user, title and source returns the existing certificate. */
export async function issueCertificate(input: {
  userId: string | null;
  holderName: string;
  email?: string | null;
  title: string;
  competencies: string[];
  grade?: string | null;
  sourceType: string;
  sourceId: string;
}) {
  const existing = input.userId
    ? await db.certificate.findFirst({
        where: { userId: input.userId, title: input.title, sourceId: input.sourceId, revokedAt: null },
      })
    : null;
  if (existing) return existing;

  const certificate = await db.certificate.create({
    data: {
      code: newCertificateCode(),
      userId: input.userId,
      holderName: input.holderName,
      title: input.title,
      competencies: input.competencies,
      grade: input.grade ?? null,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
    },
  });
  if (input.userId) await awardBadge(input.userId, "certified");
  if (input.email) {
    const pdf = await certificatePdf(certificate);
    await sendEmail({
      to: input.email,
      subject: `Your certificate: ${certificate.title}`,
      text: `Congratulations ${certificate.holderName}.\n\nYour certificate is attached.\nCertificate ID: ${certificate.code}\nAnyone can verify it at ${verifyUrl(certificate.code)}`,
      attachments: [{ filename: `${certificate.code}.pdf`, content: pdf, contentType: "application/pdf" }],
    });
  }
  return certificate;
}

export function linkedInShareUrl(cert: { code: string; title: string; issuedAt: Date }): string {
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: cert.title,
    organizationName: "MYHRCRAFT",
    issueYear: String(cert.issuedAt.getUTCFullYear()),
    issueMonth: String(cert.issuedAt.getUTCMonth() + 1),
    certUrl: verifyUrl(cert.code),
    certId: cert.code,
  });
  return `https://www.linkedin.com/profile/add?${params}`;
}
