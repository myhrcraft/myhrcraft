// npm run db:seed
// Always safe to re-run: existing records are never overwritten, so staff edits survive.
//
//   Default:           admin account, 30-day curriculum, plus question bank, templates and exams as
//                      unpublished drafts for your team to review.
//   SEED_DEMO=true:    also publishes everything, and adds sample courses, batches, posts, prices and
//                      demo logins. For local testing only. Never set this in production.

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { CURRICULUM } from "../src/content/curriculum";
import { QUESTION_BANK } from "../src/content/question-bank";
import { connectionOptions } from "../src/lib/db-url";

const db = new PrismaClient({ adapter: new PrismaPg(connectionOptions(process.env.DATABASE_URL)) });
// UI preview mode (see src/lib/preview.ts) adds sample activity, so signed-in pages are not empty.
const PREVIEW = process.env.NODE_ENV !== "production" && process.env.UI_PREVIEW === "true";
const DEMO = process.env.SEED_DEMO === "true";
if (DEMO && !/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("SEED_DEMO=true is only allowed against a database on this computer. Demo logins have known passwords.");
}
const DAY = 86_400_000;

async function ensureUser(input: {
  email: string;
  name: string;
  password: string;
  role: "ADMIN" | "MANAGER" | "TRAINER" | "LEARNER";
  handle?: string;
  titleEn?: string;
  titleBn?: string;
  bioEn?: string;
  bioBn?: string;
  certificateName?: string;
}) {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) return existing;
  const { password, ...profile } = input;
  const user = await db.user.create({ data: { ...profile, emailVerified: true } });
  await db.account.create({
    data: { id: randomUUID(), accountId: user.id, providerId: "credential", userId: user.id, password: await hashPassword(password) },
  });
  return user;
}

async function seedCore() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.startsWith("change-me")) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before seeding.");
  }
  const admin = await ensureUser({ email, password, name: "MYHRCRAFT Admin", role: "ADMIN" });

  for (const item of CURRICULUM) {
    await db.challengeDay.upsert({
      where: { day: item.day },
      update: {},
      create: {
        day: item.day,
        week: item.week,
        kind: item.kind,
        titleEn: item.title.en,
        titleBn: item.title.bn,
        contentEn: item.content.en,
        contentBn: item.content.bn,
        taskEn: item.task.en,
        taskBn: item.task.bn,
        minutes: item.minutes,
      },
    });
  }

  const status = DEMO ? "PUBLISHED" : "DRAFT";
  for (const question of QUESTION_BANK) {
    await db.question.upsert({
      where: { slug: question.slug },
      update: {},
      create: {
        slug: question.slug,
        topic: question.topic,
        difficulty: question.difficulty,
        pool: question.pool,
        status,
        isPublicPage: question.isPublicPage ?? false,
        challengeWeek: question.week,
        stemEn: question.stemEn,
        stemBn: question.stemBn,
        options: question.options.map(([en, bn]) => ({ en, bn })),
        correctIndex: question.correct,
        explanationEn: question.explanationEn,
        explanationBn: question.explanationBn,
      },
    });
  }

  const competencies = ["Labour law and HR compliance", "Recruitment and onboarding", "Pay, leave and settlement", "Performance management", "Employee relations"];
  await db.exam.upsert({
    where: { slug: "hr-certification" },
    update: {},
    create: {
      slug: "hr-certification",
      titleEn: "MYHRCRAFT HR Certification Exam",
      titleBn: "MYHRCRAFT HR সার্টিফিকেশন পরীক্ষা",
      descriptionEn: "A timed exam across the core areas of HR practice in Bangladesh. Questions are drawn at random from a reviewed bank, and you get your result as soon as you finish.",
      descriptionBn: "বাংলাদেশের HR চর্চার মূল ক্ষেত্রগুলোর ওপর সময়সীমাবদ্ধ পরীক্ষা। পর্যালোচিত প্রশ্নব্যাংক থেকে এলোমেলোভাবে প্রশ্ন নেওয়া হয় এবং শেষ করার সঙ্গে সঙ্গে ফল পাবেন।",
      questionCount: 20,
      durationMin: 40,
      passPercent: 60,
      priceBdt: DEMO ? 2000 : 0,
      certificateTitle: "MYHRCRAFT Certified HR Professional",
      competencies,
      published: DEMO,
    },
  });
  await db.exam.upsert({
    where: { slug: "thirty-day-final" },
    update: {},
    create: {
      slug: "thirty-day-final",
      titleEn: "30-Day HR Certification: Final Exam",
      titleBn: "৩০ দিনের HR সার্টিফিকেশন: চূড়ান্ত পরীক্ষা",
      descriptionEn: "The timed final exam on Day 30.",
      descriptionBn: "৩০তম দিনের সময়সীমাবদ্ধ চূড়ান্ত পরীক্ষা।",
      questionCount: 20,
      durationMin: 45,
      passPercent: 60,
      priceBdt: 0,
      certificateTitle: "MYHRCRAFT Certified HR Practitioner (30-Day)",
      competencies,
      published: DEMO,
      isChallengeFinal: true,
    },
  });

  await db.templateDoc.upsert({
    where: { slug: "labour-act-checklist" },
    update: {},
    create: {
      slug: "labour-act-checklist",
      category: "labour-law",
      published: DEMO,
      titleEn: "Labour Act HR compliance checklist",
      titleBn: "শ্রম আইন HR কমপ্লায়েন্স চেকলিস্ট",
      descEn: "A self-check of the HR documents and practices a Bangladeshi company should review after recent changes in labour law.",
      descBn: "শ্রম আইনের সাম্প্রতিক পরিবর্তনের পর একটি বাংলাদেশি প্রতিষ্ঠানের যেসব HR নথি ও চর্চা পর্যালোচনা করা উচিত, তার স্ব-যাচাই তালিকা।",
      bodyEn: `Check each item against the latest official text of the law. This list helps you find gaps, and it does not replace legal advice.

## Documents

- Every employee has a signed appointment letter that matches their current role and pay
- Service rules or an HR manual exist, and were reviewed after the latest change in law
- Attendance, leave and wage records are complete and kept for the required period
- Personnel files are complete and stored securely

## Pay and benefits

- Salary structure is written down, and pay slips show the breakdown
- Overtime is approved, recorded and calculated correctly for those it applies to
- Leave entitlements in your policy match the current law
- Final settlements are calculated in writing and paid on time

## Conduct and fairness

- Misconduct cases follow notice, a chance to respond, inquiry and a recorded decision
- Employees know how to raise a grievance
- A harassment complaints committee exists, and staff know how to reach it

## Ownership

- One named person tracks changes in labour law
- Policies have a review date
`,
      bodyBn: `প্রতিটি বিষয় আইনের সর্বশেষ সরকারি পাঠের সঙ্গে মিলিয়ে দেখুন। এই তালিকা ঘাটতি খুঁজে পেতে সাহায্য করে, তবে আইনি পরামর্শের বিকল্প নয়।

## নথি

- প্রত্যেক কর্মীর বর্তমান পদ ও বেতনের সঙ্গে মিলে যায় এমন স্বাক্ষরিত নিয়োগপত্র আছে
- সার্ভিস রুলস বা HR ম্যানুয়াল আছে এবং আইনের সর্বশেষ পরিবর্তনের পর পর্যালোচনা করা হয়েছে
- হাজিরা, ছুটি ও মজুরির রেকর্ড সম্পূর্ণ এবং নির্ধারিত সময় পর্যন্ত সংরক্ষিত
- পার্সোনেল ফাইল সম্পূর্ণ ও নিরাপদে সংরক্ষিত

## বেতন ও সুবিধা

- বেতন কাঠামো লিখিত এবং পে-স্লিপে বিভাজন দেখানো হয়
- প্রযোজ্য ক্ষেত্রে ওভারটাইম অনুমোদিত, রেকর্ডকৃত ও সঠিকভাবে হিসাব করা হয়
- নীতিতে উল্লেখিত ছুটির প্রাপ্যতা বর্তমান আইনের সঙ্গে মেলে
- চূড়ান্ত নিষ্পত্তি লিখিতভাবে হিসাব করে সময়মতো পরিশোধ করা হয়

## আচরণ ও ন্যায্যতা

- অসদাচরণের ক্ষেত্রে নোটিশ, জবাবের সুযোগ, তদন্ত ও নথিভুক্ত সিদ্ধান্ত অনুসরণ করা হয়
- কর্মীরা জানেন কীভাবে অভিযোগ জানাতে হয়
- হয়রানি অভিযোগ কমিটি আছে এবং কর্মীরা জানেন কীভাবে যোগাযোগ করবেন

## দায়িত্ব

- একজন নির্দিষ্ট ব্যক্তি শ্রম আইনের পরিবর্তন অনুসরণ করেন
- নীতিগুলোর পর্যালোচনার তারিখ আছে
`,
    },
  });
  await db.templateDoc.upsert({
    where: { slug: "appointment-letter-format" },
    update: {},
    create: {
      slug: "appointment-letter-format",
      category: "templates",
      published: DEMO,
      titleEn: "Appointment letter format",
      titleBn: "নিয়োগপত্রের ফরম্যাট",
      descEn: "A clear starting format for an appointment letter. Have it checked against current law and your own policies before use.",
      descBn: "নিয়োগপত্রের একটি স্পষ্ট প্রাথমিক ফরম্যাট। ব্যবহারের আগে বর্তমান আইন ও আপনার নীতির সঙ্গে মিলিয়ে নিন।",
      bodyEn: `**[Company name and address]**

Date: [date]

To: [employee name and address]

**Subject: Letter of appointment**

Dear [name],

We are pleased to appoint you as **[position]** in the **[department]**, reporting to **[manager's title]**, on the following terms:

1. **Joining date:** [date]
2. **Place of work:** [location]
3. **Classification:** [classification under the law]
4. **Probation:** [period, in line with the law]
5. **Salary:** Gross BDT [amount] a month, made up of basic BDT [amount], house rent BDT [amount], medical BDT [amount] and conveyance BDT [amount]
6. **Working hours and weekly holiday:** [details]
7. **Leave and benefits:** as set out in the company's HR policy and the law
8. **Ending employment:** notice period and procedure, in line with the law
9. **Confidentiality:** [clause]

Please sign and return the copy of this letter to accept.

For [company name]

[Name, title and signature]

Accepted by: [employee signature and date]
`,
      bodyBn: `**[প্রতিষ্ঠানের নাম ও ঠিকানা]**

তারিখ: [তারিখ]

প্রতি: [কর্মীর নাম ও ঠিকানা]

**বিষয়: নিয়োগপত্র**

প্রিয় [নাম],

আমরা আনন্দের সঙ্গে আপনাকে **[বিভাগ]** বিভাগে **[পদ]** হিসেবে নিয়োগ দিচ্ছি, আপনি **[ম্যানেজারের পদবি]**-এর কাছে রিপোর্ট করবেন। শর্তাবলি নিম্নরূপ:

১. **যোগদানের তারিখ:** [তারিখ]
২. **কর্মস্থল:** [স্থান]
৩. **শ্রেণি:** [আইন অনুযায়ী শ্রেণি]
৪. **প্রবেশনকাল:** [আইন অনুযায়ী মেয়াদ]
৫. **বেতন:** মাসিক মোট [পরিমাণ] টাকা, যার মধ্যে মূল বেতন [পরিমাণ] টাকা, বাড়িভাড়া [পরিমাণ] টাকা, চিকিৎসা [পরিমাণ] টাকা ও যাতায়াত [পরিমাণ] টাকা
৬. **কর্মঘণ্টা ও সাপ্তাহিক ছুটি:** [বিবরণ]
৭. **ছুটি ও সুবিধা:** প্রতিষ্ঠানের HR নীতি ও আইন অনুযায়ী
৮. **চাকরি সমাপ্তি:** আইন অনুযায়ী নোটিশের মেয়াদ ও প্রক্রিয়া
৯. **গোপনীয়তা:** [ধারা]

সম্মতি জানাতে এই পত্রের কপিতে স্বাক্ষর করে ফেরত দিন।

[প্রতিষ্ঠানের নাম]-এর পক্ষে

[নাম, পদবি ও স্বাক্ষর]

গ্রহণ করেছেন: [কর্মীর স্বাক্ষর ও তারিখ]
`,
    },
  });

  return admin;
}

/** Everything here is sample data with made-up prices, to see the site working. */
async function seedDemo() {
  const trainer = await ensureUser({
    email: "trainer@hrcraft.test",
    password: "Demo-Trainer-2026",
    name: "Demo Trainer",
    role: "TRAINER",
    handle: "demo-trainer",
    titleEn: "Sample trainer profile",
    titleBn: "নমুনা প্রশিক্ষক প্রোফাইল",
    bioEn: "This is a placeholder profile. Replace it with your real trainer's name, credentials and experience.",
    bioBn: "এটি একটি নমুনা প্রোফাইল। আপনার প্রকৃত প্রশিক্ষকের নাম, যোগ্যতা ও অভিজ্ঞতা দিয়ে এটি প্রতিস্থাপন করুন।",
  });
  await ensureUser({ email: "assessor@hrcraft.test", password: "Demo-Assessor-2026", name: "Demo Assessor", role: "TRAINER" });
  await ensureUser({ email: "manager@hrcraft.test", password: "Demo-Manager-2026", name: "Demo Manager", role: "MANAGER" });
  await ensureUser({ email: "learner@hrcraft.test", password: "Demo-Learner-2026", name: "Demo Learner", role: "LEARNER", certificateName: "Demo Learner" });

  await db.siteSetting.upsert({ where: { key: "challengePriceBdt" }, update: {}, create: { key: "challengePriceBdt", value: "3000" } });

  const quiz = await db.question.findMany({ where: { challengeWeek: 3 }, select: { id: true }, take: 3 });

  const courseData = [
    {
      slug: "hr-generalist",
      titleEn: "HR Generalist Certificate",
      titleBn: "HR জেনারেলিস্ট সার্টিফিকেট",
      summaryEn: "The core skills of an HR generalist in Bangladesh, from hiring to final settlement.",
      summaryBn: "নিয়োগ থেকে চূড়ান্ত নিষ্পত্তি পর্যন্ত বাংলাদেশে একজন HR জেনারেলিস্টের মূল দক্ষতা।",
      priceBdt: 6500,
      hours: 24,
      sort: 1,
    },
    {
      slug: "labour-law-for-hr",
      titleEn: "Labour Law for HR Professionals",
      titleBn: "HR পেশাজীবীদের জন্য শ্রম আইন",
      summaryEn: "Read the law with confidence and turn it into policies, letters and processes that hold up.",
      summaryBn: "আত্মবিশ্বাসের সঙ্গে আইন পড়ুন এবং তা টেকসই নীতি, চিঠি ও প্রক্রিয়ায় রূপ দিন।",
      priceBdt: 4500,
      hours: 16,
      sort: 2,
    },
    {
      slug: "payroll-and-settlement",
      titleEn: "Payroll and Final Settlement in Practice",
      titleBn: "পে-রোল ও চূড়ান্ত নিষ্পত্তি: বাস্তব চর্চা",
      summaryEn: "Build a monthly payroll in a spreadsheet, and calculate final settlements step by step.",
      summaryBn: "স্প্রেডশিটে মাসিক পে-রোল তৈরি করুন এবং ধাপে ধাপে চূড়ান্ত নিষ্পত্তি হিসাব করুন।",
      priceBdt: 3500,
      hours: 10,
      sort: 3,
    },
  ];

  for (const data of courseData) {
    const exists = await db.course.findUnique({ where: { slug: data.slug } });
    if (exists) continue;
    await db.course.create({
      data: {
        ...data,
        published: true,
        level: "Beginner",
        trainerId: trainer.id,
        descriptionEn: "This is a **sample course** for testing the platform. Replace this text, the lessons and the price in the admin portal before launch.",
        descriptionBn: "প্ল্যাটফর্ম পরীক্ষার জন্য এটি একটি **নমুনা কোর্স**। চালুর আগে অ্যাডমিন পোর্টালে এই লেখা, লেসন ও মূল্য বদলে নিন।",
        outcomesEn: ["Apply the topic to real HR cases", "Produce documents you can use at work", "Earn a certificate you can share"],
        outcomesBn: ["বাস্তব HR কেসে বিষয়টি প্রয়োগ করতে পারবেন", "কর্মক্ষেত্রে ব্যবহারযোগ্য নথি তৈরি করতে পারবেন", "শেয়ারযোগ্য সনদ অর্জন করতে পারবেন"],
        faq: [
          {
            qEn: "Can I learn at my own pace?",
            aEn: "Yes. Lessons stay open after you enrol, and live classes are scheduled inside the course.",
            qBn: "আমি কি নিজের গতিতে শিখতে পারব?",
            aBn: "হ্যাঁ। ভর্তির পর লেসন খোলা থাকে, আর লাইভ ক্লাসের সময়সূচি কোর্সের ভেতরেই থাকে।",
          },
        ],
        modules: {
          create: [
            {
              titleEn: "Getting started",
              titleBn: "শুরু করা যাক",
              sort: 1,
              lessons: {
                create: [
                  { titleEn: "How this course works", titleBn: "এই কোর্স যেভাবে চলে", kind: "READING", minutes: 8, isPreview: true, sort: 1, bodyEn: "Each module has short lessons, a quiz and a practical task. Your trainer reviews every task.", bodyBn: "প্রতিটি মডিউলে ছোট লেসন, একটি কুইজ ও একটি ব্যবহারিক কাজ থাকে। প্রশিক্ষক প্রতিটি কাজ পর্যালোচনা করেন।" },
                  { titleEn: "The HR function in a Bangladeshi company", titleBn: "বাংলাদেশি প্রতিষ্ঠানে HR-এর কাজ", kind: "READING", minutes: 12, sort: 2, bodyEn: "Sample lesson text. Add your own video and notes in the admin portal.", bodyBn: "নমুনা লেসন। অ্যাডমিন পোর্টালে আপনার ভিডিও ও নোট যোগ করুন।" },
                ],
              },
            },
            {
              titleEn: "Apply it",
              titleBn: "প্রয়োগ করুন",
              sort: 2,
              lessons: {
                create: [
                  { titleEn: "Check your understanding", titleBn: "আপনার বোঝাপড়া যাচাই করুন", kind: "QUIZ", minutes: 10, sort: 1, questionIds: quiz.map((q) => q.id), bodyEn: "Answer every question. You need 60% to complete this lesson.", bodyBn: "সব প্রশ্নের উত্তর দিন। এই লেসন শেষ করতে ৬০% দরকার।" },
                  { titleEn: "Practical assignment", titleBn: "ব্যবহারিক অ্যাসাইনমেন্ট", kind: "ASSIGNMENT", minutes: 30, sort: 2, bodyEn: "Prepare a short document applying this module to a real or sample company, and upload it.", bodyBn: "একটি বাস্তব বা নমুনা প্রতিষ্ঠানে এই মডিউল প্রয়োগ করে একটি ছোট নথি তৈরি করে আপলোড করুন।" },
                  { titleEn: "Live Q&A with your trainer", titleBn: "প্রশিক্ষকের সঙ্গে লাইভ প্রশ্নোত্তর", kind: "LIVE", minutes: 60, sort: 3, bodyEn: "Bring your questions.", bodyBn: "আপনার প্রশ্নগুলো নিয়ে আসুন।" },
                ],
              },
            },
          ],
        },
      },
    });
  }

  const now = Date.now();
  const batchData = [
    { slug: "hr-essentials-dhaka", titleEn: "HR Essentials: Classroom Batch", titleBn: "HR এসেনশিয়ালস: ক্লাসরুম ব্যাচ", offset: 21, seats: 24, priceBdt: 8000, earlyBirdBdt: 6500 },
    { slug: "labour-law-workshop", titleEn: "Labour Law Workshop for HR Teams", titleBn: "HR টিমের জন্য শ্রম আইন কর্মশালা", offset: 45, seats: 16, priceBdt: 5000, earlyBirdBdt: null },
  ];
  for (const data of batchData) {
    const { offset, ...fields } = data;
    await db.batch.upsert({
      where: { slug: data.slug },
      update: {},
      create: {
        ...fields,
        published: true,
        trainerId: trainer.id,
        summaryEn: "A sample classroom batch for testing registration, payment and QR check-in.",
        summaryBn: "নিবন্ধন, পেমেন্ট ও QR চেক-ইন পরীক্ষার জন্য একটি নমুনা ক্লাসরুম ব্যাচ।",
        descriptionEn: "Replace this text, the venue and the price in the admin portal before launch.",
        descriptionBn: "চালুর আগে অ্যাডমিন পোর্টালে এই লেখা, ভেন্যু ও মূল্য বদলে নিন।",
        startsAt: new Date(now + offset * DAY),
        endsAt: new Date(now + (offset + 2) * DAY),
        scheduleEn: "Fridays and Saturdays, 10am to 4pm",
        scheduleBn: "শুক্র ও শনিবার, সকাল ১০টা থেকে বিকেল ৪টা",
        venueEn: "Sample venue",
        venueBn: "নমুনা ভেন্যু",
        venueAddress: "Dhaka",
        earlyBirdUntil: data.earlyBirdBdt ? new Date(now + (offset - 7) * DAY) : null,
      },
    });
  }

  const posts = [
    {
      slug: "check-hr-policies-after-law-change",
      category: "labour-law",
      ctaKind: "CONSULTANCY",
      titleEn: "How to check your HR policies after a labour law change",
      titleBn: "শ্রম আইন বদলালে HR নীতি কীভাবে যাচাই করবেন",
      excerptEn: "A practical order of work for HR teams when the law changes: find the official text, map the impact, update and tell people.",
      excerptBn: "আইন বদলালে HR টিমের কাজের ব্যবহারিক ধারা: সরকারি পাঠ খুঁজুন, প্রভাব চিহ্নিত করুন, হালনাগাদ করুন এবং সবাইকে জানান।",
      bodyEn: `*Sample article. Have your subject expert review it before publishing.*

When labour law changes, the risk is rarely the headline. It is the old clause still sitting in your appointment letter.

## Start from the official text

Read the gazetted text. Summaries are useful for awareness, but they are not what an inspector or a court will rely on.

## Map what it touches

List every document and process affected: letters, leave policy, payroll, and how you end employment.

## Update, then tell people

Get approval, update the documents, brief your managers and keep proof that staff were told.

## Set a review date

Give one named person the job of tracking changes, and add a review date to every policy.`,
      bodyBn: `*নমুনা লেখা। প্রকাশের আগে আপনার বিশেষজ্ঞকে দিয়ে পর্যালোচনা করান।*

শ্রম আইন বদলালে ঝুঁকি শিরোনামে থাকে না। ঝুঁকি থাকে নিয়োগপত্রে থেকে যাওয়া পুরোনো ধারায়।

## সরকারি পাঠ থেকে শুরু করুন

গেজেটের পাঠ পড়ুন। সারসংক্ষেপ জানার জন্য ভালো, তবে পরিদর্শক বা আদালত এর ওপর নির্ভর করবে না।

## কোথায় প্রভাব পড়ছে দেখুন

যেসব নথি ও প্রক্রিয়ায় প্রভাব পড়ে তার তালিকা করুন: চিঠি, ছুটি নীতি, পে-রোল এবং চাকরি সমাপ্তির প্রক্রিয়া।

## হালনাগাদ করুন, তারপর জানান

অনুমোদন নিন, নথি হালনাগাদ করুন, ম্যানেজারদের ব্রিফ করুন এবং কর্মীদের জানানোর প্রমাণ রাখুন।

## পর্যালোচনার তারিখ ঠিক করুন

পরিবর্তন অনুসরণের দায়িত্ব একজন নির্দিষ্ট ব্যক্তিকে দিন এবং প্রতিটি নীতিতে পর্যালোচনার তারিখ দিন।`,
    },
    {
      slug: "structured-interviews-small-companies",
      category: "recruitment",
      ctaKind: "PRACTICE",
      titleEn: "Structured interviews for small companies",
      titleBn: "ছোট প্রতিষ্ঠানের জন্য কাঠামোবদ্ধ ইন্টারভিউ",
      excerptEn: "You do not need an HR department to run a fair interview. You need the same questions and a simple scorecard.",
      excerptBn: "ন্যায্য ইন্টারভিউয়ের জন্য HR বিভাগ লাগে না। লাগে একই প্রশ্ন ও একটি সহজ স্কোরকার্ড।",
      bodyEn: `*Sample article. Have your subject expert review it before publishing.*

Most bad hires come from comparing candidates on different conversations.

## Write the questions first

Choose five questions tied to the job, and ask every candidate the same ones.

## Score straight away

Use a simple 1 to 5 scale, and score each answer before you talk to anyone else.

## Decide on the evidence

Compare the scores, and discuss the biggest differences.`,
      bodyBn: `*নমুনা লেখা। প্রকাশের আগে আপনার বিশেষজ্ঞকে দিয়ে পর্যালোচনা করান।*

বেশিরভাগ ভুল নিয়োগ হয় প্রার্থীদের ভিন্ন ভিন্ন আলোচনার ভিত্তিতে তুলনা করার কারণে।

## আগে প্রশ্ন লিখুন

চাকরির সঙ্গে সম্পর্কিত পাঁচটি প্রশ্ন বেছে নিন এবং প্রত্যেক প্রার্থীকে একই প্রশ্ন করুন।

## সঙ্গে সঙ্গে নম্বর দিন

১ থেকে ৫-এর সহজ স্কেল ব্যবহার করুন এবং অন্য কারও সঙ্গে কথা বলার আগেই প্রতিটি উত্তরে নম্বর দিন।

## প্রমাণের ভিত্তিতে সিদ্ধান্ত নিন

নম্বর তুলনা করুন এবং সবচেয়ে বড় পার্থক্যগুলো নিয়ে আলোচনা করুন।`,
    },
    {
      slug: "final-settlement-checklist",
      category: "payroll",
      ctaKind: "COURSE",
      titleEn: "A final settlement checklist that avoids disputes",
      titleBn: "বিরোধ এড়াতে চূড়ান্ত নিষ্পত্তির চেকলিস্ট",
      excerptEn: "Most settlement disputes come from unclear working. Show the calculation, explain every deduction and pay on time.",
      excerptBn: "বেশিরভাগ নিষ্পত্তির বিরোধ হয় অস্পষ্ট হিসাবের কারণে। হিসাব দেখান, প্রতিটি কর্তন ব্যাখ্যা করুন এবং সময়মতো পরিশোধ করুন।",
      bodyEn: `*Sample article. Have your subject expert review it before publishing.*

## Before you calculate

Confirm the last working day, the type of separation and the leave balance.

## Show your working

List each item owed and each deduction, on one page, with the basis for it.

## Close the file

Get a signed acknowledgement and keep it in the personnel file.`,
      bodyBn: `*নমুনা লেখা। প্রকাশের আগে আপনার বিশেষজ্ঞকে দিয়ে পর্যালোচনা করান।*

## হিসাবের আগে

শেষ কর্মদিবস, চাকরি সমাপ্তির ধরন ও ছুটির ব্যালান্স নিশ্চিত করুন।

## হিসাব দেখান

প্রাপ্য প্রতিটি বিষয় ও প্রতিটি কর্তন ভিত্তিসহ এক পৃষ্ঠায় তালিকা করুন।

## ফাইল বন্ধ করুন

স্বাক্ষরিত প্রাপ্তিস্বীকার নিন এবং পার্সোনেল ফাইলে রাখুন।`,
    },
  ];
  for (const [index, post] of posts.entries()) {
    await db.post.upsert({
      where: { slug: post.slug },
      update: {},
      create: { ...post, status: "PUBLISHED", authorId: trainer.id, tags: [], publishedAt: new Date(now - (index + 1) * 5 * DAY) },
    });
  }

  const plans = [
    { slug: "starter", nameEn: "Starter", nameBn: "স্টার্টার", minHeadcount: 1, maxHeadcount: 25, priceBdt: 15000, sort: 1 },
    { slug: "growth", nameEn: "Growth", nameBn: "গ্রোথ", minHeadcount: 26, maxHeadcount: 75, priceBdt: 30000, sort: 2 },
    { slug: "scale", nameEn: "Scale", nameBn: "স্কেল", minHeadcount: 76, maxHeadcount: 200, priceBdt: 55000, sort: 3 },
  ];
  for (const plan of plans) {
    await db.smePlan.upsert({
      where: { slug: plan.slug },
      update: {},
      create: {
        ...plan,
        published: true,
        featuresEn: ["Monthly payroll support", "HR letters and documents", "Labour law queries", "A named HR consultant"],
        featuresBn: ["মাসিক পে-রোল সহায়তা", "HR চিঠি ও নথি", "শ্রম আইন সংক্রান্ত প্রশ্ন", "একজন নির্দিষ্ট HR পরামর্শক"],
      },
    });
  }

  if ((await db.callSlot.count()) === 0) {
    const slots: Date[] = [];
    for (let day = 1; day <= 10; day++) {
      const date = new Date(now + day * DAY).toISOString().slice(0, 10);
      for (const time of ["10:00", "11:30", "15:00"]) slots.push(new Date(`${date}T${time}:00+06:00`));
    }
    await db.callSlot.createMany({ data: slots.map((startsAt) => ({ startsAt })) });
  }

  if ((await db.challengeCohort.count()) === 0) {
    const first = new Date(now + 20 * DAY).toISOString().slice(0, 8) + "01";
    await db.challengeCohort.create({ data: { nameEn: "Next monthly batch", nameBn: "পরবর্তী মাসিক ব্যাচ", startsOn: new Date(`${first}T00:00:00+06:00`) } });
  }

  const exam = await db.exam.findUniqueOrThrow({ where: { slug: "hr-certification" } });
  if ((await db.examSession.count({ where: { examId: exam.id } })) === 0) {
    await db.examSession.createMany({
      data: [
        { examId: exam.id, startsAt: new Date(now - 60_000), endsAt: new Date(now + 7 * DAY), mode: "ONLINE", seats: 50 },
        { examId: exam.id, startsAt: new Date(now + 14 * DAY), endsAt: new Date(now + 14 * DAY + 4 * 3_600_000), mode: "IN_CENTRE", venue: "Sample venue, Dhaka", seats: 30 },
      ],
    });
  }
}

async function main() {
  await seedCore();
  if (DEMO) await seedDemo();
  if (PREVIEW) await (await import("./seed-preview")).seedPreview(db);
  console.log(`Seeded${DEMO ? " with demo data" : ""}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
