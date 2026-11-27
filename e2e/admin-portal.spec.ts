import { expect, test } from "@playwright/test";
import { ADMIN, ASSESSOR, MANAGER, signIn, submitUntilNavigated, TRAINER } from "./helpers";

const stamp = Date.now();
const clientName = `E2E Client ${stamp}`;
const projectName = `E2E Audit ${stamp}`;
const courseName = `E2E Unassigned Course ${stamp}`;
// Filled by the tests that create them, then used to check who else can open them.
let clientFileHref = "";
let unassignedCourseHref = "";

test.describe("admin portal", () => {
  test("staff who did not ask for a page start in the admin portal", async ({ page }) => {
    await page.goto("/en/sign-in");
    await page.locator("main").getByLabel("Email address").fill(ADMIN.email);
    await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
    await submitUntilNavigated(page, page.getByRole("button", { name: "Sign in", exact: true }), "**/admin");
    await page.goto("/en");
    await page.locator("header").getByRole("link", { name: "Admin portal" }).click();
    await page.waitForURL("**/admin");
  });

  test("a project runs from client record to tasks and dues", async ({ page }) => {
    await signIn(page, ADMIN, "/admin/clients/new");
    await page.getByLabel("Company", { exact: true }).fill(clientName);
    await page.getByRole("button", { name: "Save client" }).click();
    await page.waitForURL(/\/admin\/clients\/c/);

    await page.getByLabel("Document name").fill("Signed proposal");
    await page.locator('input[name="file"]').setInputFiles({ name: "proposal.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% e2e\n") });
    await page.getByRole("button", { name: "Upload" }).click();
    const fileLink = page.getByRole("link", { name: "Signed proposal" });
    await expect(fileLink).toBeVisible();
    clientFileHref = (await fileLink.getAttribute("href")) ?? "";
    expect(clientFileHref).toMatch(/^\/api\/files\/clients\//);
    expect((await page.request.get(clientFileHref)).status()).toBe(200);

    await page.getByRole("link", { name: "New project" }).click();
    await page.waitForURL(/\/admin\/projects\/new\?client=/);
    await page.getByLabel("Project name").fill(projectName);
    await page.getByLabel("Status").selectOption("ACTIVE");
    await page.getByLabel("Service").selectOption("Labour Act audit");
    await page.getByLabel("Agreed fee (BDT)").fill("150000");
    await page.getByLabel("Received so far (BDT)").fill("50000");
    await page.getByRole("button", { name: "Create project" }).click();
    await page.waitForURL(/\/admin\/projects\/c/);
    await expect(page.getByLabel("Client")).toHaveValue(/.+/);
    await expect(page.locator("dl").getByText("100,000")).toBeVisible();

    await page.locator("#task-title").fill("Collect registers");
    await page.locator("#task-assignee").selectOption({ label: "Demo Trainer" });
    await page.locator("#task-due").fill("2020-01-15");
    await page.getByRole("button", { name: "Add task" }).click();
    const row = page.locator("tr", { hasText: "Collect registers" });
    await expect(row).toBeVisible();
    await page.locator("#task-title").fill("Write the report");
    await page.getByRole("button", { name: "Add task" }).click();
    await expect(page.locator("tr", { hasText: "Write the report" })).toBeVisible();

    await page.goto("/admin/projects");
    await expect(page.locator("tr", { hasText: projectName }).getByText("1 late")).toBeVisible();

    await page.getByRole("link", { name: projectName }).click();
    await page.getByLabel("Status of Collect registers").selectOption("DONE");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("dl").getByText("1 / 2")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Status of Collect registers")).toHaveValue("DONE");

    await page.goto("/admin/finance");
    const due = page.locator("tr", { hasText: clientName });
    await expect(due).toContainText("100,000");
    await expect(due).toContainText(projectName);

    await page.goto("/admin/clients");
    await page.getByRole("link", { name: clientName }).click();
    await expect(page.getByRole("link", { name: projectName })).toBeVisible();
  });

  test("the trainer pool records sessions and fee payments", async ({ page }) => {
    await signIn(page, ADMIN, "/admin/trainers");
    await page.getByRole("link", { name: "Demo Trainer" }).click();
    await page.waitForURL(/\/admin\/trainers\/c/);
    const title = `E2E session ${stamp}`;
    await page.locator("#session-title").fill(title);
    await page.locator("#session-at").fill("2030-03-10T10:00");
    await page.locator("#session-fee").fill("7000");
    await page.getByRole("button", { name: "Assign" }).click();

    const row = page.locator("tr", { hasText: title });
    await expect(row).toContainText("10 Mar 2030, 10:00 am");
    await expect(row).toContainText("Owed");
    await row.getByRole("button", { name: "Mark paid" }).click();
    await expect(row.getByText(/^Paid /)).toBeVisible();
    await row.getByRole("button", { name: "Undo" }).click();
    await expect(row.getByText("Owed")).toBeVisible();
    await row.getByRole("button", { name: "Remove" }).click();
    await expect(row).toHaveCount(0);

    await page.goto("/admin/audit");
    await expect(page.locator("tr", { hasText: "Marked a trainer fee paid" }).first()).toBeVisible();
    await expect(page.locator("tr", { hasText: "Removed a trainer session" }).first()).toBeVisible();
  });

  test("role changes are limited to admins and recorded in the audit log", async ({ page }) => {
    await signIn(page, ADMIN, `/admin/users?q=${encodeURIComponent(ASSESSOR.email)}`);
    const person = page.locator("details", { hasText: ASSESSOR.email });
    await person.locator("summary").click();
    await person.getByLabel("Role").selectOption("MANAGER");
    await person.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("details", { hasText: ASSESSOR.email }).locator(".tag")).toHaveText("Manager");

    await page.goto("/admin/audit?action=user.role");
    await expect(page.locator("tr", { hasText: "Changed a role" }).first()).toContainText('"to":"MANAGER"');

    // Put it back for the other tests.
    await page.goto(`/admin/users?q=${encodeURIComponent(ASSESSOR.email)}`);
    await page.locator("details", { hasText: ASSESSOR.email }).locator("summary").click();
    await page.locator("details", { hasText: ASSESSOR.email }).getByLabel("Role").selectOption("TRAINER");
    await page.locator("details", { hasText: ASSESSOR.email }).getByRole("button", { name: "Save" }).click();
    await expect(page.locator("details", { hasText: ASSESSOR.email }).locator(".tag")).toHaveText("Trainer");

    // Admins cannot change their own role.
    await page.goto(`/admin/users?q=${encodeURIComponent(ADMIN.email)}`);
    await page.locator("details", { hasText: ADMIN.email }).locator("summary").click();
    await expect(page.locator("details", { hasText: ADMIN.email }).getByLabel("Role")).toBeDisabled();
  });

  test("an admin creates a course that no trainer teaches", async ({ page }) => {
    await signIn(page, ADMIN, "/admin/courses/new");
    await page.getByLabel("Title (English)").fill(courseName);
    await page.getByLabel("Summary (English)").fill("Course used to check that trainers see only their own courses.");
    await page.getByLabel("Fee (BDT)").fill("1000");
    await page.getByRole("button", { name: "Save course" }).click();
    await page.waitForURL(/\/admin\/courses\/c/);
    unassignedCourseHref = new URL(page.url()).pathname;
  });

  test("a manager runs operations but cannot see finance, roles or settings", async ({ page }) => {
    await signIn(page, MANAGER, "/admin");
    const nav = page.getByRole("navigation", { name: "Admin" });
    for (const visible of ["Lead pipeline", "Clients", "Projects and audits", "Batches", "Orders and refunds", "People"]) {
      await expect(nav.getByRole("link", { name: visible })).toBeVisible();
    }
    for (const hidden of ["Finance", "Trainer pool", "Site content", "Audit log", "Question bank"]) {
      await expect(nav.getByRole("link", { name: hidden })).toHaveCount(0);
    }
    await expect(page.locator("main")).not.toContainText("Revenue");

    for (const path of ["/admin/finance", "/admin/trainers", "/admin/content", "/admin/audit"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin$/);
    }

    await page.goto(`/admin/users?q=${encodeURIComponent(TRAINER.email)}`);
    await page.locator("details", { hasText: TRAINER.email }).locator("summary").click();
    await expect(page.getByLabel("Role")).toHaveCount(0);

    await page.goto("/admin/orders");
    await expect(page.getByRole("heading", { name: "Coupons" })).toHaveCount(0);

    expect(clientFileHref).not.toBe("");
    expect((await page.request.get(clientFileHref)).status()).toBe(200);
  });

  test("a trainer sees only their own courses, tasks and work, with no money", async ({ page }) => {
    await signIn(page, TRAINER, "/admin");
    const nav = page.getByRole("navigation", { name: "Admin" });
    for (const visible of ["Projects and audits", "Courses", "Batches", "Review work"]) {
      await expect(nav.getByRole("link", { name: visible })).toBeVisible();
    }
    for (const hidden of ["Lead pipeline", "Call slots", "Finance", "People", "Clients", "Trainer pool", "Orders and refunds", "Site content", "Audit log"]) {
      await expect(nav.getByRole("link", { name: hidden })).toHaveCount(0);
    }
    await expect(page.locator("main")).not.toContainText("Revenue");
    await expect(page.locator("main")).not.toContainText("New leads");

    for (const path of ["/admin/leads", "/admin/slots", "/admin/finance", "/admin/trainers", "/admin/clients", "/admin/users", "/admin/orders", "/admin/audit"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin$/);
    }

    // A client's documents stay with admins and managers.
    expect(clientFileHref).not.toBe("");
    expect((await page.request.get(clientFileHref)).status()).toBe(404);

    // A course someone else teaches does not exist for this trainer.
    expect(unassignedCourseHref).not.toBe("");
    expect((await page.goto(unassignedCourseHref))?.status()).toBe(404);
    await page.goto("/admin/courses");
    await expect(page.getByRole("link", { name: courseName })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "New course" })).toHaveCount(0);

    // The project shows because a task is assigned to them; only that task can be changed.
    await page.goto("/admin/projects");
    await expect(page.locator("main")).not.toContainText("Balance");
    await expect(page.getByRole("link", { name: "New project" })).toHaveCount(0);
    await page.getByRole("link", { name: projectName }).click();
    await expect(page.getByLabel("Status of Collect registers")).toBeVisible();
    await expect(page.getByLabel("Status of Write the report")).toHaveCount(0);
    await expect(page.getByLabel("Agreed fee (BDT)")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add task" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(0);

    await page.goto("/admin/projects/new");
    await expect(page).toHaveURL(/\/admin\/projects$/);
  });
});
