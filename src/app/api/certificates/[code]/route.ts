import { NextResponse } from "next/server";
import { certificatePdf } from "@/lib/certificates";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { getSessionUser } from "@/lib/session";

// The PDF is for the holder and staff. Anyone else uses the public verification page.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const certificate = await db.certificate.findUnique({ where: { code } });
  if (!certificate) return new NextResponse("Not found", { status: 404 });
  const user = await getSessionUser();
  const allowed = user && (user.id === certificate.userId || can(user.role, "certificates.download.any"));
  if (!allowed || certificate.revokedAt) return new NextResponse("Not found", { status: 404 });
  const pdf = await certificatePdf(certificate);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${certificate.code}.pdf"`,
    },
  });
}
