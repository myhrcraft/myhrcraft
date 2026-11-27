"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { tryFinishChallenge } from "@/lib/assessment";
import { CAPSTONE_RUBRIC } from "@/lib/challenge-logic";
import { isPdfSafeName, issueCertificate } from "@/lib/certificates";
import { db } from "@/lib/db";
import { dhakaMidnight } from "@/lib/i18n";
import { fulfilOrder } from "@/lib/payments";
import { canEditCourseContent, canGradeSubmission, canUpdateTask, canUseBatch, lessonCourseId, moduleCourseId } from "@/lib/access";
import { audit } from "@/lib/audit";
import { isRole } from "@/lib/rbac";
import { ensure, requirePermission } from "@/lib/session";
import { saveUpload } from "@/lib/storage";
import type { ContentStatus, Difficulty, ItemType, LeadStatus, LessonKind, ProjectStatus, QuestionPool, ReviewStatus, TaskStatus } from "@/generated/prisma/client";

// Every action here starts with requirePermission (see src/lib/rbac.ts), and checks record ownership where a
// role is limited to its own records. Exports from this file are public endpoints.

const COURSE_CONTENT = ["courses.content.any", "courses.content.own"] as const;

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const optional = (form: FormData, key: string) => text(form, key) || null;
const int = (form: FormData, key: string, fallback = 0) => {
  const value = Number(text(form, key));
  return Number.isFinite(value) ? Math.round(value) : fallback;
};
const lines = (form: FormData, key: string) => text(form, key).split("\n").map((line) => line.trim()).filter(Boolean);
const checked = (form: FormData, key: string) => form.get(key) === "on";
/** datetime-local inputs carry no timezone. The team works in Bangladesh time. */
const dhakaDate = (value: string) => new Date(`${value}${value.length === 16 ? ":00" : ""}+06:00`);
const optionalDate = (form: FormData, key: string) => (text(form, key) ? dhakaDate(text(form, key)) : null);
/** Date inputs give a calendar day. It starts at midnight in Bangladesh. */
const optionalDay = (form: FormData, key: string) => (text(form, key) ? dhakaMidnight(text(form, key)) : null);
const money = (form: FormData, key: string) => Math.max(0, int(form, key));
const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);

/** Public pages are cached; this makes staff edits appear straight away. */
function refreshPublic() {
  revalidatePath("/[locale]", "layout");
}

// ---------- CRM ----------

export async function updateLeadAction(form: FormData) {
  await requirePermission("leads.manage");
  const id = text(form, "id");
  await db.lead.update({
    where: { id },
    data: {
      status: text(form, "status") as LeadStatus,
      followUpAt: optionalDate(form, "followUpAt"),
      assignedToId: optional(form, "assignedToId"),
    },
  });
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${id}`);
}

export async function moveLeadAction(form: FormData) {
  await requirePermission("leads.manage");
  await db.lead.update({ where: { id: text(form, "id") }, data: { status: text(form, "status") as LeadStatus } });
  revalidatePath("/admin/leads");
}

export async function addLeadNoteAction(form: FormData) {
  const user = await requirePermission("leads.manage");
  const leadId = text(form, "leadId");
  const body = text(form, "body");
  if (body) await db.leadNote.create({ data: { leadId, body, authorId: user.id } });
  revalidatePath(`/admin/leads/${leadId}`);
}

export async function convertLeadAction(form: FormData) {
  await requirePermission("leads.manage");
  const lead = await db.lead.findUniqueOrThrow({ where: { id: text(form, "id") }, include: { client: true } });
  if (lead.client) redirect(`/admin/clients/${lead.client.id}`);
  const client = await db.client.create({
    data: {
      name: lead.company ?? lead.name,
      size: lead.companySize,
      contactName: lead.name,
      contactPhone: lead.phone,
      contactEmail: lead.email,
      leadId: lead.id,
    },
  });
  await db.lead.update({ where: { id: lead.id }, data: { status: "WON" } });
  redirect(`/admin/clients/${client.id}`);
}

export async function createSlotsAction(form: FormData) {
  await requirePermission("slots.manage");
  const day = text(form, "day");
  const times = text(form, "times").split(/[,\s]+/).filter(Boolean);
  if (!day || times.length === 0) return;
  await db.callSlot.createMany({
    data: times.map((time) => ({ startsAt: dhakaDate(`${day}T${time.padStart(5, "0")}`) })),
    skipDuplicates: true,
  });
  revalidatePath("/admin/slots");
  revalidatePath("/[locale]/(site)/book", "page");
}

export async function deleteSlotAction(form: FormData) {
  await requirePermission("slots.manage");
  await db.callSlot.deleteMany({ where: { id: text(form, "id"), leadId: null } });
  revalidatePath("/admin/slots");
  revalidatePath("/[locale]/(site)/book", "page");
}

// ---------- Clients ----------

export async function saveClientAction(form: FormData) {
  await requirePermission("clients.manage");
  const id = text(form, "id");
  const data = {
    name: text(form, "name"),
    industry: optional(form, "industry"),
    size: optional(form, "size"),
    contactName: optional(form, "contactName"),
    contactPhone: optional(form, "contactPhone"),
    contactEmail: optional(form, "contactEmail"),
    address: optional(form, "address"),
    bin: optional(form, "bin"),
    services: lines(form, "services"),
    notes: optional(form, "notes"),
  };
  const client = id ? await db.client.update({ where: { id }, data }) : await db.client.create({ data });
  redirect(`/admin/clients/${client.id}`);
}

export async function uploadClientDocumentAction(form: FormData) {
  await requirePermission("clients.manage");
  const clientId = text(form, "clientId");
  const file = form.get("file");
  const fileKey = await saveUpload(file, `clients/${clientId}`);
  if (fileKey) {
    await db.clientDocument.create({ data: { clientId, fileKey, name: text(form, "name") || (file as File).name } });
  }
  revalidatePath(`/admin/clients/${clientId}`);
}

// ---------- Offline batches ----------

export async function saveBatchAction(form: FormData) {
  const user = await requirePermission("batches.manage");
  const id = text(form, "id");
  const titleEn = text(form, "titleEn");
  const data = {
    slug: text(form, "slug") || slugify(titleEn),
    titleEn,
    titleBn: text(form, "titleBn"),
    summaryEn: text(form, "summaryEn"),
    summaryBn: text(form, "summaryBn"),
    descriptionEn: text(form, "descriptionEn"),
    descriptionBn: text(form, "descriptionBn"),
    startsAt: dhakaDate(text(form, "startsAt")),
    endsAt: dhakaDate(text(form, "endsAt")),
    scheduleEn: text(form, "scheduleEn"),
    scheduleBn: text(form, "scheduleBn"),
    venueEn: text(form, "venueEn"),
    venueBn: text(form, "venueBn"),
    venueAddress: text(form, "venueAddress"),
    seats: int(form, "seats", 20),
    priceBdt: int(form, "priceBdt"),
    earlyBirdBdt: text(form, "earlyBirdBdt") ? int(form, "earlyBirdBdt") : null,
    earlyBirdUntil: optionalDate(form, "earlyBirdUntil"),
    brochureUrl: optional(form, "brochureUrl"),
    published: checked(form, "published"),
    trainerId: optional(form, "trainerId") ?? user.id,
  };
  const batch = id ? await db.batch.update({ where: { id }, data }) : await db.batch.create({ data });
  refreshPublic();
  redirect(`/admin/batches/${batch.id}`);
}

export async function checkInAction(form: FormData) {
  await requirePermission("batches.checkin");
  const token = text(form, "token");
  await db.registration.updateMany({ where: { ticketToken: token, status: "CONFIRMED", attendedAt: null }, data: { attendedAt: new Date() } });
  revalidatePath(`/admin/check-in/${token}`);
}

export async function setAttendanceAction(form: FormData) {
  const user = await requirePermission("batches.attendance");
  const id = text(form, "id");
  const { batchId } = await db.registration.findUniqueOrThrow({ where: { id }, select: { batchId: true } });
  ensure(await canUseBatch(user, "batches.attendance", batchId));
  await db.registration.update({
    where: { id },
    data: { attendedAt: checked(form, "attended") ? new Date() : null, grade: optional(form, "grade") },
  });
  revalidatePath(`/admin/batches/${batchId}`);
}

// ---------- Courses ----------

const faqFromLines = (form: FormData) => {
  // One Q&A per line: English question | English answer | Bangla question | Bangla answer
  const rows = lines(form, "faq").map((line) => line.split("|").map((part) => part.trim()));
  return rows.filter((row) => row.length >= 2).map(([qEn, aEn, qBn = "", aBn = ""]) => ({ qEn, aEn, qBn, aBn }));
};

export async function saveCourseAction(form: FormData) {
  const user = await requirePermission("courses.create");
  const id = text(form, "id");
  const titleEn = text(form, "titleEn");
  const data = {
    slug: text(form, "slug") || slugify(titleEn),
    titleEn,
    titleBn: text(form, "titleBn"),
    summaryEn: text(form, "summaryEn"),
    summaryBn: text(form, "summaryBn"),
    descriptionEn: text(form, "descriptionEn"),
    descriptionBn: text(form, "descriptionBn"),
    outcomesEn: lines(form, "outcomesEn"),
    outcomesBn: lines(form, "outcomesBn"),
    level: text(form, "level") || "Beginner",
    hours: int(form, "hours"),
    priceBdt: int(form, "priceBdt"),
    coverUrl: optional(form, "coverUrl"),
    faq: faqFromLines(form),
    published: checked(form, "published"),
    trainerId: optional(form, "trainerId"),
    sort: int(form, "sort"),
  };
  const course = id ? await db.course.update({ where: { id }, data }) : await db.course.create({ data });
  await audit(user.id, id ? "course.update" : "course.create", { type: "Course", id: course.id }, {
    priceBdt: data.priceBdt,
    published: data.published,
    trainerId: data.trainerId,
  });
  refreshPublic();
  redirect(`/admin/courses/${course.id}`);
}

export async function saveModuleAction(form: FormData) {
  const user = await requirePermission(COURSE_CONTENT);
  const id = text(form, "id");
  // An existing module's course comes from the database, never from the form.
  const courseId = id ? await moduleCourseId(id) : text(form, "courseId");
  ensure(courseId !== null && (await canEditCourseContent(user, courseId)));
  const data = { titleEn: text(form, "titleEn"), titleBn: text(form, "titleBn"), sort: int(form, "sort") };
  if (id) await db.module.update({ where: { id }, data });
  else await db.module.create({ data: { ...data, courseId } });
  refreshPublic();
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function saveLessonAction(form: FormData) {
  const user = await requirePermission(COURSE_CONTENT);
  const id = text(form, "id");
  const moduleId = text(form, "moduleId");
  // The module it goes into, and for an edit the course it is in now, must both be this user's to change.
  const courseId = await moduleCourseId(moduleId);
  ensure(courseId !== null && (await canEditCourseContent(user, courseId)));
  if (id) {
    const currentCourseId = await lessonCourseId(id);
    ensure(currentCourseId !== null && (await canEditCourseContent(user, currentCourseId)));
  }
  const resources = lines(form, "resources").map((line) => {
    const [name, url] = line.split("|").map((part) => part.trim());
    return { name, url: url ?? name };
  });
  const data = {
    moduleId,
    titleEn: text(form, "titleEn"),
    titleBn: text(form, "titleBn"),
    kind: text(form, "kind") as LessonKind,
    videoUrl: optional(form, "videoUrl"),
    bodyEn: text(form, "bodyEn"),
    bodyBn: text(form, "bodyBn"),
    minutes: int(form, "minutes", 10),
    isPreview: checked(form, "isPreview"),
    sort: int(form, "sort"),
    liveAt: optionalDate(form, "liveAt"),
    liveUrl: optional(form, "liveUrl"),
    resources,
    questionIds: text(form, "questionSlugs")
      ? (await db.question.findMany({ where: { slug: { in: lines(form, "questionSlugs") } }, select: { id: true } })).map((q) => q.id)
      : [],
    passPercent: int(form, "passPercent", 60),
  };
  if (id) await db.lesson.update({ where: { id }, data });
  else await db.lesson.create({ data });
  refreshPublic();
  redirect(`/admin/courses/${courseId}`);
}

export async function deleteLessonAction(form: FormData) {
  const user = await requirePermission("courses.content.any");
  const lesson = await db.lesson.delete({ where: { id: text(form, "id") } });
  await audit(user.id, "lesson.delete", { type: "Lesson", id: lesson.id }, { title: lesson.titleEn, moduleId: lesson.moduleId });
  refreshPublic();
  revalidatePath(`/admin/courses/${text(form, "courseId")}`);
}

export async function moderateReviewAction(form: FormData) {
  await requirePermission("reviews.moderate");
  const id = text(form, "id");
  if (form.get("decision") === "delete") await db.review.delete({ where: { id } });
  else await db.review.update({ where: { id }, data: { published: true } });
  refreshPublic();
  revalidatePath("/admin/work");
}

// ---------- Blog ----------

export async function savePostAction(form: FormData) {
  const user = await requirePermission("blog.manage");
  const id = text(form, "id");
  const status = text(form, "status") as ContentStatus;
  const titleEn = text(form, "titleEn");
  const titleBn = text(form, "titleBn");
  const existing = id ? await db.post.findUnique({ where: { id } }) : null;
  const data = {
    slug: text(form, "slug") || slugify(titleEn) || `post-${Date.now()}`,
    titleEn,
    titleBn,
    excerptEn: text(form, "excerptEn"),
    excerptBn: text(form, "excerptBn"),
    bodyEn: text(form, "bodyEn"),
    bodyBn: text(form, "bodyBn"),
    category: text(form, "category"),
    tags: text(form, "tags").split(",").map((tag) => tag.trim()).filter(Boolean),
    coverUrl: optional(form, "coverUrl"),
    ctaKind: text(form, "ctaKind") || "CONSULTANCY",
    status,
    publishedAt: status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : existing?.publishedAt,
    authorId: optional(form, "authorId") ?? existing?.authorId ?? user.id,
  };
  const post = id ? await db.post.update({ where: { id }, data }) : await db.post.create({ data });
  refreshPublic();
  redirect(`/admin/blog/${post.id}`);
}

// ---------- Question bank ----------

export async function saveQuestionAction(form: FormData) {
  await requirePermission("questions.manage");
  const id = text(form, "id");
  const optionsEn = lines(form, "optionsEn");
  const optionsBn = lines(form, "optionsBn");
  const stemEn = text(form, "stemEn");
  const parsed = z.object({ correct: z.number().int().min(1).max(optionsEn.length) }).safeParse({ correct: int(form, "correct") });
  if (!parsed.success || optionsEn.length < 2) throw new Error("A question needs at least two options and a valid correct option number.");
  const data = {
    slug: text(form, "slug") || `${slugify(stemEn).slice(0, 60)}-${Date.now().toString(36)}`,
    stemEn,
    stemBn: text(form, "stemBn"),
    options: optionsEn.map((en, index) => ({ en, bn: optionsBn[index] ?? "" })),
    correctIndex: parsed.data.correct - 1,
    explanationEn: text(form, "explanationEn"),
    explanationBn: text(form, "explanationBn"),
    difficulty: text(form, "difficulty") as Difficulty,
    topic: text(form, "topic"),
    pool: text(form, "pool") as QuestionPool,
    status: text(form, "status") as ContentStatus,
    isPublicPage: checked(form, "isPublicPage"),
    challengeWeek: text(form, "challengeWeek") ? int(form, "challengeWeek") : null,
  };
  if (id) await db.question.update({ where: { id }, data });
  else await db.question.create({ data });
  refreshPublic();
  redirect("/admin/questions");
}

// ---------- Exams ----------

export async function saveExamAction(form: FormData) {
  await requirePermission("exams.manage");
  const id = text(form, "id");
  const titleEn = text(form, "titleEn");
  const data = {
    slug: text(form, "slug") || slugify(titleEn),
    titleEn,
    titleBn: text(form, "titleBn"),
    descriptionEn: text(form, "descriptionEn"),
    descriptionBn: text(form, "descriptionBn"),
    questionCount: int(form, "questionCount", 20),
    durationMin: int(form, "durationMin", 45),
    passPercent: int(form, "passPercent", 60),
    priceBdt: int(form, "priceBdt"),
    certificateTitle: text(form, "certificateTitle"),
    competencies: lines(form, "competencies"),
    published: checked(form, "published"),
  };
  if (id) await db.exam.update({ where: { id }, data });
  else await db.exam.create({ data });
  refreshPublic();
  revalidatePath("/admin/exams");
}

export async function createExamSessionAction(form: FormData) {
  await requirePermission("exams.manage");
  await db.examSession.create({
    data: {
      examId: text(form, "examId"),
      startsAt: dhakaDate(text(form, "startsAt")),
      endsAt: dhakaDate(text(form, "endsAt")),
      mode: text(form, "mode") === "IN_CENTRE" ? "IN_CENTRE" : "ONLINE",
      venue: optional(form, "venue"),
      seats: int(form, "seats", 50),
    },
  });
  refreshPublic();
  revalidatePath("/admin/exams");
}

// ---------- Certificates ----------

export async function issueManualCertificateAction(form: FormData) {
  const user = await requirePermission("certificates.manage");
  const holderName = text(form, "holderName");
  if (!isPdfSafeName(holderName)) throw new Error("The certificate name must be in English letters.");
  await audit(user.id, "certificate.issue_manual", undefined, { holderName, title: text(form, "title") });
  await issueCertificate({
    userId: null,
    holderName,
    email: optional(form, "email"),
    title: text(form, "title"),
    competencies: lines(form, "competencies"),
    grade: optional(form, "grade"),
    sourceType: "MANUAL",
    sourceId: `manual-${Date.now()}`,
  });
  revalidatePath("/admin/certificates");
}

export async function revokeCertificateAction(form: FormData) {
  const user = await requirePermission("certificates.manage");
  const certificate = await db.certificate.update({
    where: { id: text(form, "id") },
    data: { revokedAt: new Date(), revokeReason: optional(form, "reason") },
  });
  await audit(user.id, "certificate.revoke", { type: "Certificate", id: certificate.id }, { code: certificate.code, reason: certificate.revokeReason });
  revalidatePath("/admin/certificates");
}

export async function reissueCertificateAction(form: FormData) {
  const user = await requirePermission("certificates.manage");
  const old = await db.certificate.findUniqueOrThrow({ where: { id: text(form, "id") }, include: { user: { select: { email: true } } } });
  const holderName = text(form, "holderName") || old.holderName;
  if (!isPdfSafeName(holderName)) throw new Error("The certificate name must be in English letters.");
  await db.certificate.update({ where: { id: old.id }, data: { revokedAt: new Date(), revokeReason: "Reissued" } });
  await audit(user.id, "certificate.reissue", { type: "Certificate", id: old.id }, { code: old.code, holderName });
  await issueCertificate({
    userId: old.userId,
    holderName,
    email: old.user?.email,
    title: old.title,
    competencies: old.competencies,
    grade: old.grade,
    sourceType: old.sourceType,
    sourceId: `${old.sourceId}-r${Date.now()}`,
  });
  revalidatePath("/admin/certificates");
}

// ---------- Reviewing learner work ----------

export async function reviewAssignmentAction(form: FormData) {
  const user = await requirePermission("work.grade");
  const submission = await db.assignmentSubmission.findUniqueOrThrow({ where: { id: text(form, "id") }, select: { id: true, lessonId: true } });
  ensure(await canGradeSubmission(user, submission));
  await db.assignmentSubmission.update({
    where: { id: submission.id },
    data: { status: text(form, "status") as ReviewStatus, feedback: optional(form, "feedback"), reviewerId: user.id },
  });
  revalidatePath("/admin/work");
}

export async function reviewChipAction(form: FormData) {
  await requirePermission("challenge.assess");
  await db.chipProgress.update({
    where: { id: text(form, "id") },
    data: { status: text(form, "status") as ReviewStatus, feedback: optional(form, "feedback") },
  });
  revalidatePath("/admin/work");
}

export async function scoreCapstoneAction(form: FormData) {
  const user = await requirePermission("challenge.assess");
  const chipId = text(form, "chipId");
  const rubric = Object.fromEntries(
    CAPSTONE_RUBRIC.map((item) => [item.key, Math.min(item.max, Math.max(0, int(form, item.key)))]),
  );
  const total = Object.values(rubric).reduce((sum, value) => sum + value, 0);
  await db.capstoneScore.upsert({
    where: { chipId_assessorId: { chipId, assessorId: user.id } },
    create: { chipId, assessorId: user.id, rubric, total, comment: optional(form, "comment") },
    update: { rubric, total, comment: optional(form, "comment") },
  });
  const chip = await db.chipProgress.findUniqueOrThrow({ where: { id: chipId }, include: { enrollment: true } });
  await tryFinishChallenge(chip.enrollment.userId);
  revalidatePath("/admin/work");
}

// ---------- Orders and refunds ----------

export async function resolveRefundAction(form: FormData) {
  const user = await requirePermission("refunds.decide");
  const id = text(form, "id");
  const approve = form.get("decision") === "approve";
  const refund = await db.refundRequest.update({
    where: { id },
    data: { status: approve ? "APPROVED" : "REJECTED", adminNote: optional(form, "note"), resolvedAt: new Date() },
  });
  if (approve) await db.order.update({ where: { id: refund.orderId }, data: { status: "REFUNDED" } });
  await audit(user.id, approve ? "refund.approve" : "refund.reject", { type: "Order", id: refund.orderId }, { refundId: id });
  revalidatePath("/admin/orders");
}

export async function approveHeldPaymentAction(form: FormData) {
  const user = await requirePermission("payments.confirm");
  const id = text(form, "id");
  await fulfilOrder(id);
  await audit(user.id, "payment.confirm", { type: "Order", id });
  revalidatePath("/admin/orders");
}

export async function saveCouponAction(form: FormData) {
  const user = await requirePermission("coupons.manage");
  const coupon = await db.coupon.create({
    data: {
      code: text(form, "code").toUpperCase(),
      percentOff: text(form, "percentOff") ? int(form, "percentOff") : null,
      flatOffBdt: text(form, "flatOffBdt") ? int(form, "flatOffBdt") : null,
      maxUses: text(form, "maxUses") ? int(form, "maxUses") : null,
      expiresAt: optionalDate(form, "expiresAt"),
      itemType: (optional(form, "itemType") as ItemType | null) ?? null,
      company: optional(form, "company"),
    },
  });
  await audit(user.id, "coupon.create", { type: "Coupon", id: coupon.id }, { code: coupon.code, percentOff: coupon.percentOff, flatOffBdt: coupon.flatOffBdt });
  revalidatePath("/admin/orders");
}

export async function toggleCouponAction(form: FormData) {
  const user = await requirePermission("coupons.manage");
  const coupon = await db.coupon.update({ where: { id: text(form, "id") }, data: { active: form.get("active") === "true" } });
  await audit(user.id, coupon.active ? "coupon.enable" : "coupon.disable", { type: "Coupon", id: coupon.id }, { code: coupon.code });
  revalidatePath("/admin/orders");
}

// ---------- Site content ----------

export async function saveSettingsAction(form: FormData) {
  const user = await requirePermission("content.manage");
  const entries = [...form.entries()].filter(([key]) => key.startsWith("setting_"));
  await db.$transaction(
    entries.map(([key, value]) => {
      const name = key.replace("setting_", "");
      const clean = String(value).trim();
      return clean
        ? db.siteSetting.upsert({ where: { key: name }, create: { key: name, value: clean }, update: { value: clean } })
        : db.siteSetting.deleteMany({ where: { key: name } });
    }),
  );
  await audit(user.id, "settings.save", undefined, { keys: entries.map(([key]) => key.replace("setting_", "")) });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveTestimonialAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const data = {
    quoteEn: text(form, "quoteEn"),
    quoteBn: text(form, "quoteBn"),
    name: text(form, "name"),
    role: text(form, "role"),
    company: optional(form, "company"),
    published: checked(form, "published"),
    sort: int(form, "sort"),
  };
  if (id) await db.testimonial.update({ where: { id }, data });
  else await db.testimonial.create({ data });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveLogoAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const data = { name: text(form, "name"), imageUrl: text(form, "imageUrl"), url: optional(form, "url"), published: checked(form, "published"), sort: int(form, "sort") };
  if (id) await db.clientLogo.update({ where: { id }, data });
  else await db.clientLogo.create({ data });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveStatAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const data = { value: text(form, "value"), labelEn: text(form, "labelEn"), labelBn: text(form, "labelBn"), published: checked(form, "published"), sort: int(form, "sort") };
  if (id) await db.siteStat.update({ where: { id }, data });
  else await db.siteStat.create({ data });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function deleteTrustItemAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const kind = text(form, "kind");
  if (kind === "testimonial") await db.testimonial.delete({ where: { id } });
  if (kind === "logo") await db.clientLogo.delete({ where: { id } });
  if (kind === "stat") await db.siteStat.delete({ where: { id } });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function savePlanAction(form: FormData) {
  const user = await requirePermission("content.manage");
  const id = text(form, "id");
  const nameEn = text(form, "nameEn");
  const data = {
    slug: text(form, "slug") || slugify(nameEn),
    nameEn,
    nameBn: text(form, "nameBn"),
    minHeadcount: int(form, "minHeadcount"),
    maxHeadcount: text(form, "maxHeadcount") ? int(form, "maxHeadcount") : null,
    priceBdt: int(form, "priceBdt"),
    featuresEn: lines(form, "featuresEn"),
    featuresBn: lines(form, "featuresBn"),
    published: checked(form, "published"),
    sort: int(form, "sort"),
  };
  const plan = id ? await db.smePlan.update({ where: { id }, data }) : await db.smePlan.create({ data });
  await audit(user.id, "plan.save", { type: "SmePlan", id: plan.id }, { priceBdt: plan.priceBdt, published: plan.published });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveTemplateAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const titleEn = text(form, "titleEn");
  const data = {
    slug: text(form, "slug") || slugify(titleEn),
    titleEn,
    titleBn: text(form, "titleBn"),
    descEn: text(form, "descEn"),
    descBn: text(form, "descBn"),
    bodyEn: text(form, "bodyEn"),
    bodyBn: text(form, "bodyBn"),
    category: text(form, "category") || "templates",
    published: checked(form, "published"),
  };
  if (id) await db.templateDoc.update({ where: { id }, data });
  else await db.templateDoc.create({ data });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveCohortAction(form: FormData) {
  await requirePermission("content.manage");
  const id = text(form, "id");
  const data = {
    nameEn: text(form, "nameEn"),
    nameBn: text(form, "nameBn"),
    startsOn: dhakaMidnight(text(form, "startsOn")),
    liveUrl: optional(form, "liveUrl"),
    communityUrl: optional(form, "communityUrl"),
  };
  if (id) await db.challengeCohort.update({ where: { id }, data });
  else await db.challengeCohort.create({ data });
  refreshPublic();
  revalidatePath("/admin/content");
}

export async function saveChallengeDayAction(form: FormData) {
  await requirePermission("challenge.content");
  await db.challengeDay.update({
    where: { day: int(form, "day") },
    data: {
      contentEn: text(form, "contentEn"),
      contentBn: text(form, "contentBn"),
      taskEn: text(form, "taskEn"),
      taskBn: text(form, "taskBn"),
      videoUrl: optional(form, "videoUrl"),
    },
  });
  refreshPublic();
  revalidatePath("/admin/challenge");
}

// ---------- Team ----------

export async function updateUserAction(form: FormData) {
  const admin = await requirePermission("users.manage");
  const id = text(form, "id");
  const requested = text(form, "role");
  if (requested && !isRole(requested)) throw new Error("Unknown role.");
  const before = await db.user.findUniqueOrThrow({ where: { id }, select: { role: true } });
  // An admin cannot change their own role, so nobody locks the team out by accident.
  const role = id !== admin.id && isRole(requested) ? requested : before.role;
  await db.user.update({
    where: { id },
    data: {
      role,
      handle: optional(form, "handle"),
      titleEn: optional(form, "titleEn"),
      titleBn: optional(form, "titleBn"),
      bioEn: optional(form, "bioEn"),
      bioBn: optional(form, "bioBn"),
    },
  });
  if (role !== before.role) await audit(admin.id, "user.role", { type: "User", id }, { from: before.role, to: role });
  refreshPublic();
  revalidatePath("/admin/users");
  revalidatePath("/admin/trainers");
  revalidatePath(`/admin/trainers/${id}`);
}

// ---------- Consultancy projects ----------

const PROJECT_STATUSES: ProjectStatus[] = ["PLANNED", "ACTIVE", "ON_HOLD", "DONE"];
const TASK_STATUSES: TaskStatus[] = ["TODO", "DOING", "DONE"];

export async function saveProjectAction(form: FormData) {
  await requirePermission("projects.manage");
  const id = text(form, "id");
  const status = text(form, "status") as ProjectStatus;
  if (!PROJECT_STATUSES.includes(status)) return;
  const data = {
    title: text(form, "title"),
    clientId: text(form, "clientId"),
    service: optional(form, "service"),
    status,
    ownerId: optional(form, "ownerId"),
    startsOn: optionalDay(form, "startsOn"),
    dueOn: optionalDay(form, "dueOn"),
    feeBdt: money(form, "feeBdt"),
    paidBdt: money(form, "paidBdt"),
    notes: optional(form, "notes"),
  };
  const project = id ? await db.project.update({ where: { id }, data }) : await db.project.create({ data });
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${project.id}`);
}

export async function addProjectTaskAction(form: FormData) {
  await requirePermission("projects.manage");
  const projectId = text(form, "projectId");
  const title = text(form, "title");
  if (!title) return;
  await db.projectTask.create({ data: { projectId, title, assigneeId: optional(form, "assigneeId"), dueOn: optionalDay(form, "dueOn") } });
  revalidatePath(`/admin/projects/${projectId}`);
}

/** Open to trainers for the tasks assigned to them. */
export async function setProjectTaskStatusAction(form: FormData) {
  const user = await requirePermission("projects.tasks.update");
  const status = text(form, "status") as TaskStatus;
  if (!TASK_STATUSES.includes(status)) return;
  const id = text(form, "id");
  ensure(await canUpdateTask(user, id));
  const task = await db.projectTask.update({ where: { id }, data: { status } });
  revalidatePath(`/admin/projects/${task.projectId}`);
  revalidatePath("/admin/projects");
}

export async function deleteProjectTaskAction(form: FormData) {
  await requirePermission("projects.manage");
  const task = await db.projectTask.delete({ where: { id: text(form, "id") } });
  revalidatePath(`/admin/projects/${task.projectId}`);
}

// ---------- Trainer pool ----------

export async function addTrainerAssignmentAction(form: FormData) {
  await requirePermission("trainers.manage");
  const trainerId = text(form, "trainerId");
  const title = text(form, "title");
  const sessionAt = text(form, "sessionAt");
  if (!title || !sessionAt) return;
  await db.trainerAssignment.create({
    data: { trainerId, title, batchId: optional(form, "batchId"), sessionAt: dhakaDate(sessionAt), feeBdt: money(form, "feeBdt"), notes: optional(form, "notes") },
  });
  revalidatePath(`/admin/trainers/${trainerId}`);
  revalidatePath("/admin/trainers");
}

export async function toggleTrainerFeePaidAction(form: FormData) {
  const user = await requirePermission("trainers.manage");
  const id = text(form, "id");
  const current = await db.trainerAssignment.findUniqueOrThrow({ where: { id } });
  await db.trainerAssignment.update({ where: { id }, data: { paidAt: current.paidAt ? null : new Date() } });
  await audit(user.id, current.paidAt ? "trainer_fee.unpaid" : "trainer_fee.paid", { type: "TrainerAssignment", id }, { feeBdt: current.feeBdt, trainerId: current.trainerId });
  revalidatePath(`/admin/trainers/${current.trainerId}`);
  revalidatePath("/admin/trainers");
}

export async function deleteTrainerAssignmentAction(form: FormData) {
  const user = await requirePermission("trainers.manage");
  const row = await db.trainerAssignment.delete({ where: { id: text(form, "id") } });
  await audit(user.id, "trainer_fee.delete", { type: "TrainerAssignment", id: row.id }, { feeBdt: row.feeBdt, paid: Boolean(row.paidAt), trainerId: row.trainerId });
  revalidatePath(`/admin/trainers/${row.trainerId}`);
  revalidatePath("/admin/trainers");
}
