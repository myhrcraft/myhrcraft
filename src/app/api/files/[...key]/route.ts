import { NextResponse } from "next/server";
import { canGradeSubmission } from "@/lib/access";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { getSessionUser, type SessionUser } from "@/lib/session";
import { readUpload } from "@/lib/storage";

const notFound = () => new NextResponse("Not found", { status: 404 });

/**
 * Who may read a private upload. Keys look like assignments/<userId>/<uuid>.pdf, chips/<userId>/<uuid>.pdf
 * or clients/<clientId>/<uuid>.pdf. Anything else is refused.
 */
async function mayRead(user: SessionUser, key: string[]): Promise<boolean> {
  const [folder, owner] = key;
  const fileKey = key.join("/");
  if (folder === "clients") return can(user.role, "files.clients");
  if (folder === "chips") return owner === user.id || can(user.role, "challenge.assess");
  if (folder === "assignments") {
    if (owner === user.id) return true;
    if (!can(user.role, "work.grade")) return false;
    const submission = await db.assignmentSubmission.findFirst({ where: { fileKey }, select: { lessonId: true } });
    return submission !== null && (await canGradeSubmission(user, submission));
  }
  return false;
}

// Uploads are private. Every refusal answers "not found", so nobody learns which files exist.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const user = await getSessionUser();
  if (!user || key.some((part) => part === ".." || part === "") || !(await mayRead(user, key))) return notFound();

  const file = await readUpload(key.join("/"));
  if (!file) return notFound();
  return new NextResponse(new Uint8Array(file.body), {
    headers: {
      "content-type": file.contentType,
      "content-disposition": `attachment; filename="${key.at(-1)}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
