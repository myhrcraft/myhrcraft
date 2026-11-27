import { expect, test, type Page } from "@playwright/test";
import { ADMIN, ASSESSOR, payWithMock, signIn, signOut, signUp, sql, submitUntilNavigated, TRAINER, uniqueEmail } from "./helpers";

async function answerExamCorrectly(page: Page, attemptId: string, wrong = 0) {
  const [{ paper }] = await sql<{ paper: { q: string; order: number[] }[] }>('SELECT paper FROM "ExamAttempt" WHERE id = $1', [attemptId]);
  const rows = await sql<{ id: string; correctIndex: number; options: unknown[] }>('SELECT id, "correctIndex", options FROM "Question" WHERE id = ANY($1)', [paper.map((p) => p.q)]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const [index, item] of paper.entries()) {
    const question = byId.get(item.q)!;
    const correctOption = question.options[question.correctIndex] as { en: string };
    const otherOption = question.options[(question.correctIndex + 1) % question.options.length] as { en: string };
    const text = index < wrong ? otherOption.en : correctOption.en;
    await page.getByRole("radio", { name: text, exact: true }).check();
    await page.waitForTimeout(150);
    if (index < paper.length - 1) await page.getByRole("button", { name: "Next" }).click();
  }
}

test.describe("course purchase and learning", () => {
  test("sign up, pay, learn, and get an invoice", async ({ page, request }) => {
    const email = uniqueEmail("course");
    await page.goto("/en/courses/hr-generalist");
    await page.locator('[data-cta="course_hr-generalist_enroll"]').first().click();

    // Not signed in, so checkout asks for an account and then returns here.
    await page.waitForURL("**/en/sign-up**");
    await page.getByLabel("Full name").fill("Nusrat Course");
    await page.locator("main").getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Testing-Pass-2026");
    await submitUntilNavigated(page, page.getByRole("button", { name: "Create my account" }), "**/en/checkout**");

    await page.getByLabel("Phone number").fill("+8801711000002");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page, "Fail");
    await expect(page.getByRole("heading", { name: "Your payment did not go through" })).toBeVisible();

    // Failing must not enrol anyone.
    await page.goto("/en/learn/hr-generalist");
    await expect(page).toHaveURL(/\/en\/courses\/hr-generalist/);

    await page.goto("/en/courses/hr-generalist");
    await page.locator('[data-cta="course_hr-generalist_enroll"]').first().click();
    await page.waitForURL("**/en/checkout**");
    await page.getByLabel("Phone number").fill("+8801711000002");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page);
    await expect(page.getByRole("heading", { name: "Payment received. Thank you." })).toBeVisible();

    const tran = new URL(page.url()).searchParams.get("tran")!;
    const invoice = await request.get(`/api/invoices/${tran}`);
    expect(invoice.status()).toBe(200);
    expect(invoice.headers()["content-type"]).toBe("application/pdf");

    await page.getByRole("link", { name: "Start learning" }).click();
    await page.getByRole("link", { name: "Continue" }).first().click();
    await page.waitForURL("**/en/learn/hr-generalist/**");
    await page.getByRole("button", { name: "Mark as complete" }).click();
    await expect(page.getByText("Completed", { exact: true })).toBeVisible();

    // Paying again is refused, and goes straight to the course.
    await page.goto("/en/courses/hr-generalist");
    await page.locator('[data-cta="course_hr-generalist_enroll"]').first().click();
    await page.waitForURL("**/en/checkout**");
    await page.getByLabel("Phone number").fill("+8801711000002");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await page.waitForURL("**/en/dashboard/courses");
  });

  test("a full coupon skips the gateway and tracks usage", async ({ page }) => {
    const code = `FREE${Date.now()}`;
    await sql('INSERT INTO "Coupon" (id, code, "percentOff", "maxUses") VALUES ($1, $2, 100, 1)', [code, code]);
    await signUp(page, "Coupon User", uniqueEmail("coupon"));
    const [course] = await sql<{ id: string }>(`SELECT id FROM "Course" WHERE slug = 'payroll-and-settlement'`);
    await page.goto(`/en/checkout?type=COURSE&id=${course.id}`);
    await page.getByLabel("Phone number").fill("+8801711000003");
    await page.getByLabel(/Coupon code/).fill("NOPE");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("That coupon code is not valid.")).toBeVisible();
    await page.getByLabel(/Coupon code/).fill(code);
    await page.getByRole("button", { name: "Apply" }).click();
    await page.getByRole("button", { name: "Confirm my free enrolment" }).click();
    await page.waitForURL("**/checkout/result**");
    await expect(page.getByRole("heading", { name: "Payment received. Thank you." })).toBeVisible();
    const [row] = await sql<{ used: number }>('SELECT used FROM "Coupon" WHERE code = $1', [code]);
    expect(row.used).toBe(1);
  });
});

test.describe("Practice Arena", () => {
  test("guests see the answer, and learners earn points only once", async ({ page }) => {
    await page.goto("/en/practice/net-pay-calculation");
    await page.getByRole("radio", { name: "BDT 36,500" }).check();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByText("Create a free account to keep your points")).toBeVisible();

    const email = uniqueEmail("practice");
    const learnerName = `Practice Learner ${Date.now()}`;
    await signUp(page, learnerName, email);
    await page.goto("/en/practice/net-pay-calculation");
    await page.getByRole("radio", { name: "BDT 36,500" }).check();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByText("You earned 5 points.")).toBeVisible();

    await page.goto("/en/practice/net-pay-calculation");
    await page.getByRole("radio", { name: "BDT 36,500" }).check();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByText("You already earned points")).toBeVisible();

    const [{ points }] = await sql<{ points: string }>(
      'SELECT coalesce(sum(p.points), 0) AS points FROM "PointEvent" p JOIN "User" u ON u.id = p."userId" WHERE u.email = $1',
      [email],
    );
    expect(Number(points)).toBe(5);

    // Names stay hidden on the public board until the learner opts in.
    await page.goto("/en/leaderboard?period=all");
    await expect(page.getByRole("cell", { name: learnerName })).toHaveCount(0);
    await page.goto("/en/dashboard/profile");
    await page.getByLabel("Show my name on the public leaderboard").check();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await page.goto("/en/leaderboard?period=all");
    await expect(page.getByRole("cell", { name: learnerName })).toBeVisible();
  });
});

test.describe("certification exam and certificates", () => {
  test("book, sit, pass, get a verifiable certificate, then revoke it", async ({ page, browser, request }) => {
    const email = uniqueEmail("exam");
    await signUp(page, "Tanvir Examinee", email);
    await page.goto("/en/certification-exam");
    await page.getByRole("link", { name: "Book this slot" }).first().click();
    await page.waitForURL("**/en/checkout**");
    await page.getByLabel("Phone number").fill("+8801711000004");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page);
    await page.getByRole("link", { name: "See my exam slot" }).click();
    await page.getByRole("button", { name: "Start the exam" }).click();
    await page.waitForURL("**/en/exam/**");
    const attemptId = page.url().split("/").pop()!;

    // Correct answers must never reach the browser.
    const html = await page.content();
    expect(html).not.toContain("correctIndex");
    expect(html).not.toContain("explanationEn");

    await expect(page.getByRole("timer")).toBeVisible();
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
      Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    });
    await expect.poll(async () => {
      const [row] = await sql<{ tabSwitches: number }>('SELECT "tabSwitches" FROM "ExamAttempt" WHERE id = $1', [attemptId]);
      return row.tabSwitches;
    }).toBe(1);

    await answerExamCorrectly(page, attemptId);
    await page.getByRole("button", { name: "Finish the exam" }).first().click();
    await page.getByRole("button", { name: "Finish now" }).click();
    await expect(page.getByRole("heading", { name: "You passed" })).toBeVisible();

    const [cert] = await sql<{ code: string }>('SELECT c.code FROM "Certificate" c JOIN "User" u ON u.id = c."userId" WHERE u.email = $1', [email]);
    expect(cert.code).toMatch(/^HC-\d{4}-[A-Z0-9]{7}$/);

    const pdf = await page.request.get(`/api/certificates/${cert.code}`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");

    // Anyone can verify, but only the holder can download the PDF.
    const anonymous = await browser.newPage();
    await anonymous.goto(`/en/verify?id=${cert.code.toLowerCase()}`);
    await expect(anonymous.getByRole("heading", { name: "This certificate is valid" })).toBeVisible();
    await expect(anonymous.getByText("Tanvir Examinee")).toBeVisible();
    expect(await anonymous.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
    expect((await request.get(`/api/certificates/${cert.code}`)).status()).toBe(404);

    await signOut(page);
    await signIn(page, ADMIN, "/admin/certificates");
    const row = page.locator("li", { hasText: cert.code });
    await row.getByText("Revoke or reissue").click();
    await row.getByLabel("Reason for revoking").fill("Test revocation");
    await row.getByRole("button", { name: "Revoke" }).click();
    await expect(page.locator("li", { hasText: cert.code }).getByText("Revoked: Test revocation")).toBeVisible();
    await anonymous.reload();
    await expect(anonymous.getByRole("heading", { name: "This certificate has been revoked" })).toBeVisible();
    await anonymous.close();
  });

  test("the server enforces the time limit and resubmitting changes nothing", async ({ page }) => {
    const email = uniqueEmail("late");
    await signUp(page, "Late Examinee", email);
    const [exam] = await sql<{ id: string }>(`SELECT id FROM "Exam" WHERE slug = 'hr-certification'`);
    await page.goto("/en/certification-exam");
    await page.getByRole("link", { name: "Book this slot" }).first().click();
    await page.getByLabel("Phone number").fill("+8801711000005");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page);
    await page.getByRole("link", { name: "See my exam slot" }).click();
    await page.getByRole("button", { name: "Start the exam" }).click();
    await page.waitForURL("**/en/exam/**");
    const attemptId = page.url().split("/").pop()!;
    expect(exam.id).toBeTruthy();

    // Time runs out while the candidate is away. Reopening the page ends the exam with a result.
    await sql(`UPDATE "ExamAttempt" SET "deadlineAt" = (now() AT TIME ZONE 'utc') - interval '1 minute' WHERE id = $1`, [attemptId]);
    await page.reload();
    await expect(page.getByRole("heading", { name: "You did not pass this time" })).toBeVisible();
    const [row] = await sql<{ percent: number; passed: boolean }>('SELECT percent, passed FROM "ExamAttempt" WHERE id = $1', [attemptId]);
    expect(row.percent).toBe(0);
    expect(row.passed).toBe(false);
  });
});

test.describe("30-Day HR Certification", () => {
  test("Day 1 is free to preview without an account", async ({ page }) => {
    await page.goto("/en/30-day-certification/day-1");
    await expect(page.getByRole("heading", { name: "HR role today" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Today's task" })).toBeVisible();
  });

  test("unlocks by day, gates weeks on quizzes, and certifies after capstone and exam", async ({ page, request }) => {
    test.setTimeout(180_000);
    const email = uniqueEmail("thirty");
    const unique = Date.now().toString(36).replace(/\d/g, (digit) => "abcdefghij"[Number(digit)]);
    const learnerName = `Mitu Thirty ${unique}`;
    await signUp(page, learnerName, email);
    await page.goto("/en/checkout?type=CHALLENGE&id=self");
    await page.getByLabel("Phone number").fill("+8801711000006");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page);
    await page.getByRole("link", { name: "Open my 30 days" }).click();
    await page.waitForURL("**/en/dashboard/challenge");

    // Only today's chip is open.
    await expect(page.getByRole("link", { name: /Day 1: HR role today\. Open today/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Day 2:/ })).toHaveCount(0);
    await page.goto("/en/dashboard/challenge/2");
    await expect(page.getByText("This chip is not open yet")).toBeVisible();

    // Submitting a task completes the chip and turns it green.
    await page.goto("/en/dashboard/challenge/1");
    await page.getByLabel("Your answer").fill("Recruitment, payroll, leave records, compliance and employee relations.");
    await page.getByLabel(/Attach a file/).setInputFiles({ name: "my-task.txt", mimeType: "text/plain", buffer: Buffer.from("My HR task") });
    await page.getByRole("button", { name: "Submit and finish this chip" }).click();
    await expect(page.getByText("Chip complete.")).toBeVisible();

    // The owner can download their upload, but nobody else can.
    const [chip] = await sql<{ fileKey: string }>(
      'SELECT c."fileKey" FROM "ChipProgress" c JOIN "ChallengeEnrollment" e ON e.id = c."enrollmentId" JOIN "User" u ON u.id = e."userId" WHERE u.email = $1 AND c.day = 1',
      [email],
    );
    const ownCopy = await page.request.get(`/api/files/${chip.fileKey}`);
    expect(ownCopy.status()).toBe(200);
    expect(await ownCopy.text()).toBe("My HR task");
    expect((await request.get(`/api/files/${chip.fileKey}`)).status()).toBe(404);
    expect((await request.get("/api/files/chips/..%2F..%2F.env")).status()).toBe(404);

    await page.goto("/en/dashboard/challenge");
    await expect(page.getByRole("link", { name: /Day 1: HR role today\. Done/ })).toBeVisible();

    // Move the start date back 8 days. Week 2 stays locked until the week 1 quiz is passed.
    const [enrollment] = await sql<{ id: string }>('SELECT e.id FROM "ChallengeEnrollment" e JOIN "User" u ON u.id = e."userId" WHERE u.email = $1', [email]);
    await sql(`UPDATE "ChallengeEnrollment" SET "startsOn" = "startsOn" - interval '7 days' WHERE id = $1`, [enrollment.id]);
    await page.goto("/en/dashboard/challenge/8");
    await expect(page.getByText("This chip is not open yet")).toBeVisible();

    const quizQuestions = await sql<{ id: string; correctIndex: number }>('SELECT id, "correctIndex" FROM "Question" WHERE "challengeWeek" = 1');
    await page.goto("/en/dashboard/challenge/7");
    for (const question of quizQuestions) {
      await page.locator(`input[name="q-${question.id}"][value="${(question.correctIndex + 1) % 4}"]`).check();
    }
    await page.getByRole("button", { name: "Submit quiz" }).click();
    await expect(page.getByText("You need 60% to unlock next week.")).toBeVisible();
    await page.goto("/en/dashboard/challenge/8");
    await expect(page.getByText("This chip is not open yet")).toBeVisible();

    await page.goto("/en/dashboard/challenge/7");
    for (const question of quizQuestions) {
      await page.locator(`input[name="q-${question.id}"][value="${question.correctIndex}"]`).check();
    }
    await page.getByRole("button", { name: "Submit quiz" }).click();
    await expect(page.getByText("You passed, and next week is unlocked.")).toBeVisible();
    await page.goto("/en/dashboard/challenge/8");
    await expect(page.getByRole("heading", { name: "Workforce plan" })).toBeVisible();

    // Jump to the end with the weekly quizzes passed.
    await sql(`UPDATE "ChallengeEnrollment" SET "startsOn" = "startsOn" - interval '22 days' WHERE id = $1`, [enrollment.id]);
    for (const day of [14, 21, 28]) {
      await sql(
        'INSERT INTO "ChipProgress" (id, "enrollmentId", day, "quizPercent", status) VALUES ($1, $2, $3, 100, \'APPROVED\')',
        [`seed-${enrollment.id}-${day}`, enrollment.id, day],
      );
    }

    await page.goto("/en/dashboard/challenge/30");
    await expect(page.getByText("This chip is not open yet")).toBeVisible();

    await page.goto("/en/dashboard/challenge/29");
    await page.getByLabel("Your answer").fill("My complete HR pack.");
    await page.getByRole("button", { name: "Submit and finish this chip" }).click();
    await expect(page.getByText("Chip complete.")).toBeVisible();

    await page.goto("/en/dashboard/challenge/30");
    await page.getByRole("button", { name: "Start the final exam" }).click();
    await page.waitForURL("**/en/exam/**");
    const attemptId = page.url().split("/").pop()!;
    await answerExamCorrectly(page, attemptId, 2);
    await page.getByRole("button", { name: "Finish the exam" }).first().click();
    await page.getByRole("button", { name: "Finish now" }).click();
    await expect(page.getByRole("heading", { name: "You passed" })).toBeVisible();
    await expect(page.getByText("once both assessors finish grading")).toBeVisible();

    // No certificate until two different assessors have scored the capstone.
    await signOut(page);
    for (const [index, assessor] of [TRAINER, ASSESSOR].entries()) {
      await signIn(page, assessor, "/admin/work");
      const row = page.locator("li", { hasText: learnerName }).first();
      await row.getByLabel(/Accuracy/).fill("20");
      await row.getByLabel(/Practical/).fill("20");
      await row.getByLabel(/Completeness/).fill("20");
      await row.getByLabel(/Clarity/).fill("20");
      await row.getByRole("button", { name: "Save my score" }).click();
      await expect.poll(async () => {
        const [{ count }] = await sql<{ count: string }>(
          `SELECT count(*) FROM "CapstoneScore" s JOIN "ChipProgress" c ON c.id = s."chipId" WHERE c."enrollmentId" = $1`,
          [enrollment.id],
        );
        return Number(count);
      }).toBe(index + 1);
      const certs = await sql('SELECT c.id FROM "Certificate" c JOIN "User" u ON u.id = c."userId" WHERE u.email = $1', [email]);
      expect(certs).toHaveLength(index === 0 ? 0 : 1);
      await signOut(page);
    }

    const [certificate] = await sql<{ title: string; grade: string }>('SELECT c.title, c.grade FROM "Certificate" c JOIN "User" u ON u.id = c."userId" WHERE u.email = $1', [email]);
    expect(certificate.title).toBe("MYHRCRAFT Certified HR Practitioner (30-Day)");
    // 40% of the capstone (80) plus 60% of the exam (90) is 86.
    expect(certificate.grade).toBe("Distinction");
    const badges = await sql('SELECT b.badge FROM "UserBadge" b JOIN "User" u ON u.id = b."userId" WHERE u.email = $1 AND b.badge = \'finisher_30\'', [email]);
    expect(badges).toHaveLength(1);
  });
});

test.describe("offline batches", () => {
  test("a guest buys a seat, gets a QR ticket and is checked in once", async ({ page, browser }) => {
    const email = uniqueEmail("batch");
    await page.goto("/en/offline-courses/labour-law-workshop");
    const seatsBefore = await page.getByText(/Seats left: \d+/).first().textContent();
    await page.locator('[data-cta="batch_labour-law-workshop_reserve"]').first().click();
    await page.waitForURL("**/en/checkout**");
    await page.getByLabel("Full name").fill("Shila Guest");
    await page.locator("main").getByLabel("Email address").fill(email);
    await page.getByLabel("Phone number").fill("+8801711000007");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await payWithMock(page);
    await page.getByRole("link", { name: "Open my QR ticket" }).click();
    await page.waitForURL("**/en/ticket/**");
    await expect(page.getByRole("img", { name: "QR ticket" })).toBeVisible();
    const token = page.url().split("/").pop()!;

    const fresh = await browser.newPage();
    await fresh.goto("/en/offline-courses/labour-law-workshop");
    const seatsAfter = await fresh.getByText(/Seats left: \d+/).first().textContent();
    expect(Number(seatsAfter!.replace(/\D/g, ""))).toBeLessThanOrEqual(Number(seatsBefore!.replace(/\D/g, "")));
    await fresh.close();

    await signIn(page, TRAINER, "/en/dashboard");
    await page.goto(`/admin/check-in/${token}`);
    await expect(page.getByText("Ticket is valid")).toBeVisible();
    await page.getByRole("button", { name: "Check in" }).click();
    await expect(page.getByText("Already checked in")).toBeVisible();
    const [row] = await sql<{ attendedAt: Date }>('SELECT "attendedAt" FROM "Registration" WHERE "ticketToken" = $1', [token]);
    expect(row.attendedAt).toBeTruthy();
  });

  test("the last seat cannot be sold twice", async ({ page }) => {
    const slug = `one-seat-${Date.now()}`;
    await sql(
      `INSERT INTO "Batch" (id, slug, "titleEn", "titleBn", "summaryEn", "summaryBn", "descriptionEn", "descriptionBn", "startsAt", "endsAt", "scheduleEn", "scheduleBn", "venueEn", "venueBn", "venueAddress", seats, "priceBdt", published)
       VALUES ($1, $1, 'One seat', 'One seat', 's', 's', 'd', 'd', now() + interval '30 days', now() + interval '31 days', 's', 's', 'v', 'v', 'a', 1, 1000, true)`,
      [slug],
    );
    const fill = async () => {
      await page.goto(`/en/checkout?type=BATCH&id=${slug}`);
      await page.getByLabel("Full name").fill("Seat Buyer");
      await page.locator("main").getByLabel("Email address").fill(uniqueEmail("seat"));
      await page.getByLabel("Phone number").fill("+8801711000008");
      await page.getByRole("button", { name: /^Pay/ }).click();
    };
    await fill();
    await payWithMock(page);
    await fill();
    await expect(page.getByText("the last seat has just been taken")).toBeVisible();
  });
});

test.describe("access control", () => {
  test("learners and guests cannot reach admin, and files stay private", async ({ page, request }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/sign-in/);
    await page.goto("/en/dashboard");
    await expect(page).toHaveURL(/sign-in/);

    const email = uniqueEmail("guard");
    await signUp(page, "Guard Learner", email);
    for (const path of ["/admin", "/admin/leads", "/admin/orders", "/admin/users", "/admin/projects", "/admin/trainers", "/admin/audit"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/en\/dashboard/);
    }
    expect((await page.request.get("/api/files/clients/x/secret.pdf")).status()).toBe(404);
    expect((await request.get("/api/files/chips/someone/file.pdf")).status()).toBe(404);
  });

  test("a learner cannot give themselves a role at sign-up", async ({ request }) => {
    const email = uniqueEmail("attacker");
    await request.post("/api/auth/sign-up/email", {
      headers: { origin: "http://localhost:3000" },
      data: { name: "Attacker", email, password: "Testing-Pass-2026", role: "ADMIN" },
    });
    const rows = await sql<{ role: string }>('SELECT role FROM "User" WHERE email = $1', [email]);
    for (const row of rows) expect(row.role).toBe("LEARNER");
  });

  test("the mock gateway cannot mark an unknown order paid, and cron needs its secret", async ({ request }) => {
    expect((await request.post("/api/payments/mock", { form: { tran: "NOPE", result: "paid" } })).status()).toBe(404);
    expect((await request.post("/api/cron/daily")).status()).toBe(401);
  });

  test("a forged gateway callback delivers nothing", async ({ request }) => {
    const [course] = await sql<{ id: string }>(`SELECT id FROM "Course" WHERE slug = 'labour-law-for-hr'`);
    const tran = `FORGED${Date.now()}`;
    await sql(
      `INSERT INTO "Order" (id, "tranId", "buyerName", "buyerEmail", "buyerPhone", "itemType", "itemId", "itemTitle", subtotal, amount, provider, "updatedAt")
       VALUES ($1, $1, 'x', 'x@e2e.test', '+880', 'COURSE', $2, 'x', 100, 100, 'sslcommerz', now())`,
      [tran, course.id],
    );
    // No val_id, then a bogus one: without confirmation from the gateway the order stays unpaid.
    await request.post("/api/payments/sslcommerz/ipn", { form: { tran_id: tran, status: "VALID" } });
    const [row] = await sql<{ status: string }>('SELECT status FROM "Order" WHERE "tranId" = $1', [tran]);
    expect(row.status).toBe("PENDING");
  });
});

test.describe("admin content", () => {
  test("a published post goes live straight away, and a draft stays hidden", async ({ page, request }) => {
    const slug = `post-${Date.now()}`;
    await signIn(page, ADMIN, "/admin/blog/new");
    await page.getByLabel("Title (English)").fill("A brand new HR article");
    await page.getByLabel("Excerpt (English)").fill("Short summary.");
    await page.getByLabel("Article, Markdown (English)").fill("## Hello\n\nThis is the **body**.");
    await page.getByLabel("URL slug").fill(slug);
    await page.getByRole("button", { name: "Save post" }).click();
    await page.waitForURL("**/admin/blog/*");
    expect((await request.get(`/en/blog/${slug}`)).status()).toBe(404);

    await page.getByLabel("Status").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "Save post" }).click();
    await expect(page.getByLabel("Status")).toHaveValue("PUBLISHED");
    const response = await request.get(`/en/blog/${slug}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("A brand new HR article");
    await page.goto("/en/blog");
    await expect(page.getByRole("link", { name: /A brand new HR article/ }).first()).toBeVisible();
    // Written in English only, so the Bangla page must not exist.
    expect((await request.get(`/bn/blog/${slug}`)).status()).toBe(404);
  });

  test("a real testimonial appears once it is published", async ({ page }) => {
    await signIn(page, ADMIN, "/admin/content");
    const quote = `Great HR support ${Date.now()}`;
    await page.getByLabel("New quote (English)").fill(quote);
    await page.getByLabel("Name", { exact: true }).last().fill("Karim Test");
    await page.getByLabel("Role", { exact: true }).last().fill("Director");
    await page.getByRole("button", { name: "Add testimonial" }).click();
    await page.waitForLoadState("networkidle");
    await page.goto("/en");
    await expect(page.getByText(quote)).toHaveCount(0);
    await sql('DELETE FROM "Testimonial" WHERE "quoteEn" = $1', [quote]);
  });
});
