// Extra sample records for UI preview mode, so that signed-in pages and admin screens are full rather
// than empty. They live only in the private preview database on this computer and never reach production.

import type { PrismaClient } from "../src/generated/prisma/client";

const DAY = 86_400_000;

export async function seedPreview(db: PrismaClient) {
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * DAY);
  const ahead = (days: number) => new Date(now + days * DAY);

  // ---------- Contact details, so the footer and WhatsApp buttons show
  const settings = {
    whatsapp: "8801700000000",
    phone: "+880 1700-000000",
    email: "hello@hrcraft.test",
    addressEn: "Sample address, Gulshan, Dhaka",
    addressBn: "নমুনা ঠিকানা, গুলশান, ঢাকা",
    sellerBin: "000000000-0000",
    linkedin: "https://www.linkedin.com/",
    facebook: "https://www.facebook.com/",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  // ---------- Sections that stay hidden until real proof exists. Clearly marked as samples here.
  await db.testimonial.createMany({
    data: [1, 2, 3].map((n) => ({
      quoteEn: "Sample testimonial. Replace it with a real client's words, with their permission.",
      quoteBn: "নমুনা মন্তব্য। ক্লায়েন্টের অনুমতি নিয়ে তাঁর আসল কথা এখানে বসান।",
      name: `Sample client ${n}`,
      role: "HR Manager",
      company: "Sample company",
      published: true,
      sort: n,
    })),
  });
  await db.siteStat.createMany({
    data: [
      { value: "00+", labelEn: "Sample number: companies served", labelBn: "নমুনা সংখ্যা: সেবা পাওয়া প্রতিষ্ঠান", published: true, sort: 1 },
      { value: "00+", labelEn: "Sample number: professionals trained", labelBn: "নমুনা সংখ্যা: প্রশিক্ষিত পেশাজীবী", published: true, sort: 2 },
      { value: "00+", labelEn: "Sample number: certificates issued", labelBn: "নমুনা সংখ্যা: ইস্যু করা সনদ", published: true, sort: 3 },
      { value: "00", labelEn: "Sample number: years of experience", labelBn: "নমুনা সংখ্যা: অভিজ্ঞতার বছর", published: true, sort: 4 },
    ],
  });

  // ---------- People
  const learner = await db.user.update({
    where: { email: "learner@hrcraft.test" },
    data: { phone: "01700000000", company: "Sample Garments Ltd", handle: "demo-learner", isPublicProfile: true, leaderboardOptIn: true },
  });
  const trainer = await db.user.findUniqueOrThrow({ where: { email: "trainer@hrcraft.test" } });
  const admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });

  const others = await Promise.all(
    ["Farhana Akter", "Tanvir Hasan", "Nusrat Jahan", "Rakib Ahmed", "Sadia Islam"].map((name, index) =>
      db.user.create({
        data: {
          name,
          email: `sample${index + 1}@hrcraft.test`,
          emailVerified: true,
          company: "Sample company",
          leaderboardOptIn: true,
          isPublicProfile: index === 0,
          handle: index === 0 ? "sample-learner" : undefined,
          certificateName: name,
        },
      }),
    ),
  );

  // ---------- Points, leaderboard and badges
  await db.pointEvent.createMany({
    data: [learner, ...others].flatMap((user, index) =>
      [0, 1, 2, 3].map((n) => ({ userId: user.id, points: 40 - index * 5, source: "PRACTICE" as const, topic: "labour-law", dedupeKey: `preview:${user.id}:${n}`, createdAt: ago(n) })),
    ),
  });
  await db.userBadge.createMany({
    data: [
      { userId: learner.id, badge: "first_solve", awardedAt: ago(12) },
      { userId: learner.id, badge: "ten_solved", awardedAt: ago(6) },
      { userId: learner.id, badge: "streak_7", awardedAt: ago(4) },
      { userId: learner.id, badge: "certified", awardedAt: ago(2) },
    ],
  });
  const practice = await db.question.findMany({ where: { status: "PUBLISHED", pool: { in: ["PRACTICE", "BOTH"] } }, take: 6 });
  await db.practiceAttempt.createMany({
    data: practice.map((question, index) => {
      const correct = index % 3 !== 2;
      return { userId: learner.id, questionId: question.id, selectedIndex: correct ? question.correctIndex : (question.correctIndex + 1) % 4, correct, createdAt: ago(index) };
    }),
  });

  // ---------- Courses
  const generalist = await db.course.findUniqueOrThrow({ where: { slug: "hr-generalist" }, include: { modules: { orderBy: { sort: "asc" }, include: { lessons: { orderBy: { sort: "asc" } } } } } });
  const payroll = await db.course.findUniqueOrThrow({ where: { slug: "payroll-and-settlement" }, include: { modules: { include: { lessons: true } } } });
  const lessons = generalist.modules.flatMap((module) => module.lessons);
  const assignment = lessons.find((lesson) => lesson.kind === "ASSIGNMENT")!;
  const live = lessons.find((lesson) => lesson.kind === "LIVE")!;
  await db.lesson.update({ where: { id: live.id }, data: { liveAt: ahead(3), liveUrl: "https://meet.google.com/" } });

  await db.enrollment.createMany({
    data: [
      { userId: learner.id, courseId: generalist.id, createdAt: ago(20) },
      { userId: learner.id, courseId: payroll.id, createdAt: ago(40), completedAt: ago(10) },
      { userId: others[0].id, courseId: generalist.id, createdAt: ago(15) },
    ],
  });
  await db.lessonProgress.createMany({
    data: [
      ...lessons.slice(0, 2).map((lesson) => ({ userId: learner.id, lessonId: lesson.id, completedAt: ago(5) })),
      ...payroll.modules.flatMap((module) => module.lessons).map((lesson) => ({ userId: learner.id, lessonId: lesson.id, completedAt: ago(12) })),
    ],
  });
  await db.assignmentSubmission.createMany({
    data: [
      { lessonId: assignment.id, userId: learner.id, answer: "Sample answer: a short HR document for a sample company.", status: "CHANGES", feedback: "Good start. Add the notice period and resubmit.", reviewerId: trainer.id },
      { lessonId: assignment.id, userId: others[0].id, answer: "Sample answer waiting for a trainer's review.", status: "SUBMITTED" },
    ],
  });
  await db.review.createMany({
    data: [
      { courseId: generalist.id, userId: others[0].id, rating: 5, body: "Sample review. Real learner reviews appear here.", published: true },
      { courseId: payroll.id, userId: learner.id, rating: 4, body: "Sample review. Real learner reviews appear here.", published: true },
    ],
  });

  // ---------- Classroom batches and orders
  const batch = await db.batch.findUniqueOrThrow({ where: { slug: "hr-essentials-dhaka" } });
  const exam = await db.exam.findUniqueOrThrow({ where: { slug: "hr-certification" } });
  const buyer = { buyerName: learner.name, buyerEmail: learner.email, buyerPhone: "01700000000", company: "Sample Garments Ltd", provider: "mock", userId: learner.id };
  const order = (n: number, itemType: "COURSE" | "BATCH" | "EXAM" | "CHALLENGE", itemId: string, itemTitle: string, amount: number, status: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "REVIEW", days: number, extra = {}) =>
    db.order.create({
      data: {
        ...buyer,
        tranId: `PREVIEW${String(n).padStart(4, "0")}`,
        invoiceNo: status === "PAID" || status === "REFUNDED" ? `HC-2026-${String(n).padStart(5, "0")}` : null,
        itemType,
        itemId,
        itemTitle,
        subtotal: amount,
        amount,
        status,
        paidAt: status === "PAID" || status === "REFUNDED" ? ago(days) : null,
        createdAt: ago(days),
        ...extra,
      },
    });
  await order(1, "COURSE", generalist.id, generalist.titleEn, 6500, "PAID", 20);
  const refundable = await order(2, "COURSE", payroll.id, payroll.titleEn, 3500, "PAID", 3);
  const ticketOrder = await order(3, "BATCH", batch.id, batch.titleEn, 6500, "PAID", 8);
  const examOrder = await order(4, "EXAM", exam.id, exam.titleEn, 2000, "PAID", 6);
  await order(5, "CHALLENGE", "self", "30-Day HR Certification", 3000, "PAID", 11);
  await order(6, "COURSE", generalist.id, generalist.titleEn, 6500, "FAILED", 25);
  await order(7, "COURSE", generalist.id, generalist.titleEn, 6500, "PENDING", 0);
  await order(8, "COURSE", generalist.id, generalist.titleEn, 6500, "REVIEW", 1);
  await order(9, "EXAM", exam.id, exam.titleEn, 2000, "REFUNDED", 30);
  for (let month = 1; month <= 5; month++) await order(100 + month, "COURSE", generalist.id, generalist.titleEn, 6500, "PAID", month * 30, { userId: others[month - 1].id, buyerName: others[month - 1].name });
  await db.refundRequest.create({ data: { orderId: refundable.id, userId: learner.id, reason: "Sample refund request, to see how staff handle it." } });
  await db.coupon.create({ data: { code: "SAMPLE20", percentOff: 20, maxUses: 50, used: 3, expiresAt: ahead(30) } });

  await db.registration.createMany({
    data: [
      { batchId: batch.id, userId: learner.id, name: learner.name, phone: "01700000000", email: learner.email, company: "Sample Garments Ltd", status: "CONFIRMED", orderId: ticketOrder.id, ticketToken: "preview-ticket" },
      { batchId: batch.id, name: "Tanvir Hasan", phone: "01700000001", email: "sample2@hrcraft.test", status: "CONFIRMED", ticketToken: "preview-ticket-attended", attendedAt: ago(1), grade: "A" },
      { batchId: batch.id, name: "Rakib Ahmed", phone: "01700000002", email: "sample4@hrcraft.test", status: "PENDING", ticketToken: "preview-ticket-pending" },
    ],
  });

  // ---------- Exams and certificates
  const sessions = await db.examSession.findMany({ where: { examId: exam.id }, orderBy: { startsAt: "asc" } });
  const questions = await db.question.findMany({ where: { status: "PUBLISHED", pool: { in: ["EXAM", "BOTH"] } }, take: exam.questionCount });
  const paper = questions.map((question) => ({ q: question.id, order: [0, 1, 2, 3] }));

  const openBooking = await db.examBooking.create({ data: { userId: learner.id, examId: exam.id, sessionId: sessions[0].id, orderId: examOrder.id, status: "USED" } });
  await db.examAttempt.create({
    data: {
      id: "preview-exam-open",
      userId: learner.id,
      examId: exam.id,
      bookingId: openBooking.id,
      deadlineAt: new Date(now + exam.durationMin * 60_000),
      paper,
      answers: Object.fromEntries(questions.slice(0, 3).map((question) => [question.id, question.correctIndex])),
    },
  });
  const usedBooking = await db.examBooking.create({ data: { userId: learner.id, examId: exam.id, sessionId: sessions[1].id, status: "USED", createdAt: ago(30) } });
  await db.examAttempt.create({
    data: {
      id: "preview-exam-passed",
      userId: learner.id,
      examId: exam.id,
      bookingId: usedBooking.id,
      startedAt: ago(30),
      deadlineAt: ago(30),
      submittedAt: ago(30),
      paper,
      answers: {},
      correct: 16,
      percent: 80,
      passed: true,
    },
  });
  await db.examBooking.create({ data: { userId: others[1].id, examId: exam.id, sessionId: sessions[0].id, status: "CONFIRMED" } });
  await db.certificate.createMany({
    data: [
      { code: "HC-2026-PREVIEW", userId: learner.id, holderName: learner.name, title: exam.certificateTitle, competencies: exam.competencies, sourceType: "EXAM", sourceId: exam.id, issuedAt: ago(30) },
      { code: "HC-2026-REVOKED", userId: others[1].id, holderName: others[1].name, title: exam.certificateTitle, competencies: exam.competencies, sourceType: "EXAM", sourceId: exam.id, issuedAt: ago(60), revokedAt: ago(5), revokeReason: "Sample reason, to see how a cancelled certificate looks." },
    ],
  });

  // ---------- 30-Day: one learner on day 12 with one missed chip, one with a capstone waiting for assessors
  const enrollment = await db.challengeEnrollment.create({ data: { userId: learner.id, startsOn: ago(11), createdAt: ago(11) } });
  const chip = (enrollmentId: string, day: number, extra = {}) => ({
    enrollmentId,
    day,
    answer: "Sample task answer for this chip.",
    status: "APPROVED" as const,
    quizPercent: [7, 14, 21, 28].includes(day) ? 80 : null,
    ...extra,
  });
  await db.chipProgress.createMany({
    data: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map((day) =>
      chip(enrollment.id, day, {
        submittedAt: ago(12 - day),
        ...(day === 10 ? { status: "CHANGES", feedback: "Please add the signature block and resubmit." } : {}),
        ...(day === 11 ? { status: "SUBMITTED" } : {}),
      }),
    ),
  });
  await db.pointEvent.createMany({
    data: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map((day) => ({ userId: learner.id, points: 10, source: "CHIP" as const, dedupeKey: `preview:chip:${day}`, createdAt: ago(12 - day) })),
  });
  const capstoneEnrollment = await db.challengeEnrollment.create({ data: { userId: others[0].id, startsOn: ago(29), createdAt: ago(29) } });
  await db.chipProgress.createMany({
    data: Array.from({ length: 29 }, (_, index) => chip(capstoneEnrollment.id, index + 1, { submittedAt: ago(29 - index - 1), ...(index === 28 ? { status: "SUBMITTED", answer: "Sample capstone: an HR policy pack for a sample company of 120 people." } : {}) })),
  });
  const capstone = await db.chipProgress.findFirstOrThrow({ where: { enrollmentId: capstoneEnrollment.id, day: 29 } });
  await db.capstoneScore.create({
    data: { chipId: capstone.id, assessorId: trainer.id, rubric: { accuracy: 22, practical: 20, complete: 20, clarity: 18 }, total: 80, comment: "Sample first assessor's score. A second assessor is still needed." },
  });

  // ---------- Leads and clients
  const lead = (kind: "HR_CHECK" | "PROPOSAL" | "CONTACT" | "SME_PLAN" | "IN_HOUSE" | "TEMPLATE" | "HEALTH_CHECK", status: "NEW" | "CONTACTED" | "CALL_BOOKED" | "PROPOSAL" | "WON" | "LOST", name: string, company: string, days: number, extra = {}) =>
    db.lead.create({
      data: { kind, status, name, company, companySize: "51-200", phone: "01700000000", email: `lead${days}@sample.test`, message: "Sample enquiry, to see how leads look in the pipeline.", source: "preview", createdAt: ago(days), ...extra },
    });
  const assignedToId = admin.id;
  const hrCheck = await lead("HR_CHECK", "CALL_BOOKED", "Sabbir Rahman", "Sample Textiles Ltd", 2, { assignedToId, followUpAt: ahead(1) });
  await lead("HR_CHECK", "NEW", "Mitu Chowdhury", "Sample Foods Ltd", 0);
  await lead("HEALTH_CHECK", "NEW", "Arif Hossain", "Sample Logistics", 1, { meta: { score: 58, band: "Needs work", weakAreas: ["Written policies", "Payroll records"] } });
  await lead("TEMPLATE", "CONTACTED", "Lamia Sultana", "Sample Pharma", 4, { followUpAt: ago(1), assignedToId, meta: { template: "labour-act-checklist" } });
  await lead("CONTACT", "CONTACTED", "Imran Kabir", "Sample Tech", 5, { assignedToId });
  await lead("SME_PLAN", "PROPOSAL", "Rumana Haque", "Sample Retail", 7, { assignedToId, meta: { plan: "growth" } });
  const won = await lead("PROPOSAL", "WON", "Mahmud Hasan", "Sample Group", 30, { assignedToId });
  await lead("IN_HOUSE", "LOST", "Sharmin Ara", "Sample Bank", 40);
  await db.leadNote.createMany({
    data: [
      { leadId: hrCheck.id, authorId: admin.id, body: "Sample note: wants a Labour Act audit before the next inspection.", createdAt: ago(1) },
      { leadId: hrCheck.id, authorId: admin.id, body: "Sample note: call confirmed.", createdAt: ago(0) },
    ],
  });
  const slot = await db.callSlot.findFirstOrThrow({ orderBy: { startsAt: "asc" } });
  await db.callSlot.update({ where: { id: slot.id }, data: { leadId: hrCheck.id } });
  const client = await db.client.create({
    data: {
      name: "Sample Group",
      industry: "Manufacturing",
      size: "201-500",
      contactName: "Mahmud Hasan",
      contactPhone: "01700000000",
      contactEmail: "mahmud@sample.test",
      address: "Sample address, Dhaka",
      bin: "000000000-0000",
      services: ["HR policy manual", "Salary structure"],
      notes: "Sample client, to see how the client record looks.",
      leadId: won.id,
    },
  });
  await db.clientDocument.create({ data: { clientId: client.id, name: "Sample signed proposal.pdf", fileKey: "clients/preview/sample.pdf" } });
  const textiles = await db.client.create({ data: { name: "Sample Textiles Ltd", industry: "Textiles", size: "501-1000", contactName: "Sabbir Rahman", contactPhone: "01700000000", contactEmail: "sabbir@sample.test", address: "Sample address, Gazipur", services: ["Labour Act audit"], notes: "Sample client." } });
  const retail = await db.client.create({ data: { name: "Sample Retail", industry: "Retail", size: "51-200", contactName: "Rumana Haque", contactPhone: "01700000000", contactEmail: "rumana@sample.test", address: "Sample address, Dhaka", services: ["Organisation structure"], notes: "Sample client." } });

  // ---------- Consultancy projects
  const project = (data: { title: string; clientId: string; service: string; status: "PLANNED" | "ACTIVE" | "ON_HOLD" | "DONE"; startsOn: Date; dueOn: Date; feeBdt: number; paidBdt: number; notes: string }, tasks: { title: string; status: "TODO" | "DOING" | "DONE"; dueOn: Date; assigneeId: string }[]) =>
    db.project.create({ data: { ...data, ownerId: admin.id, tasks: { create: tasks } } });
  await project(
    { title: "Sample Labour Act audit", clientId: textiles.id, service: "Labour Act audit", status: "ACTIVE", startsOn: ago(14), dueOn: ahead(10), feeBdt: 150000, paidBdt: 75000, notes: "Sample project, to see how an audit is tracked." },
    [
      { title: "Collect HR records and registers", status: "DONE", dueOn: ago(10), assigneeId: admin.id },
      { title: "Interview HR and payroll staff", status: "DONE", dueOn: ago(5), assigneeId: trainer.id },
      { title: "Review leave and wage records", status: "DOING", dueOn: ago(1), assigneeId: trainer.id },
      { title: "Draft the audit report", status: "TODO", dueOn: ahead(6), assigneeId: admin.id },
      { title: "Present findings to the client", status: "TODO", dueOn: ahead(10), assigneeId: admin.id },
    ],
  );
  await project(
    { title: "Sample HR policy manual", clientId: client.id, service: "HR policy manual", status: "ACTIVE", startsOn: ago(30), dueOn: ago(2), feeBdt: 200000, paidBdt: 100000, notes: "Sample project that has passed its deadline." },
    [
      { title: "Review existing policies", status: "DONE", dueOn: ago(22), assigneeId: trainer.id },
      { title: "Write the first draft", status: "DONE", dueOn: ago(9), assigneeId: trainer.id },
      { title: "Client review meeting", status: "DOING", dueOn: ago(2), assigneeId: admin.id },
    ],
  );
  await project(
    { title: "Sample organisation structure", clientId: retail.id, service: "Organisation structure", status: "PLANNED", startsOn: ahead(7), dueOn: ahead(45), feeBdt: 120000, paidBdt: 0, notes: "Sample project that has not started." },
    [{ title: "Kick-off call", status: "TODO", dueOn: ahead(7), assigneeId: admin.id }],
  );
  await project(
    { title: "Sample salary structure", clientId: client.id, service: "Salary structure", status: "DONE", startsOn: ago(90), dueOn: ago(40), feeBdt: 90000, paidBdt: 90000, notes: "Sample finished project." },
    [{ title: "Hand over the salary grid", status: "DONE", dueOn: ago(40), assigneeId: trainer.id }],
  );

  // ---------- Trainer pool
  await db.user.update({ where: { id: trainer.id }, data: { phone: "01700000000" } });
  await db.trainerAssignment.createMany({
    data: [
      { trainerId: trainer.id, title: "Sample session: HR Essentials, day 1", batchId: batch.id, sessionAt: ahead(21), feeBdt: 15000 },
      { trainerId: trainer.id, title: "Sample session: HR Essentials, day 2", batchId: batch.id, sessionAt: ahead(22), feeBdt: 15000 },
      { trainerId: trainer.id, title: "Sample session: labour law workshop", sessionAt: ago(12), feeBdt: 12000 },
      { trainerId: trainer.id, title: "Sample session: live course class", sessionAt: ago(35), feeBdt: 8000, paidAt: ago(20) },
    ],
  });

  // ---------- Things staff work with
  await db.subscriber.createMany({ data: [1, 2, 3].map((n) => ({ email: `reader${n}@sample.test`, source: "footer" })) });
  await db.ctaEvent.createMany({
    data: ["home_book_check", "home_book_check", "home_book_check", "home_explore_courses", "home_30_day", "certificate_exam"].map((cta) => ({ cta, path: "/en", locale: "en", createdAt: ago(1) })),
  });
  await db.post.create({
    data: { slug: "sample-draft-article", category: "labour-law", status: "DRAFT", titleEn: "Sample draft article", titleBn: "নমুনা খসড়া লেখা", excerptEn: "A draft, to see how unpublished posts look in admin.", excerptBn: "খসড়া লেখা।", bodyEn: "Draft text.", bodyBn: "খসড়া।", tags: [], authorId: trainer.id },
  });
}
