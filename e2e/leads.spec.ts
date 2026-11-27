import { expect, test } from "@playwright/test";
import { ADMIN, signIn, sql, uniqueEmail } from "./helpers";

test.describe("lead capture to CRM", () => {
  test("booking a free HR check takes the slot and reaches the pipeline", async ({ page, browser }) => {
    const name = `Rafiq Booker ${Date.now()}`;
    await page.goto("/en/book");
    await page.getByLabel("Full name").fill(name);
    await page.getByLabel("Phone number").fill("+8801711000000");
    await page.getByLabel("Company name").fill("Padma Knitwear Ltd");
    await page.getByLabel("Company size").selectOption({ index: 2 });
    const slot = page.locator('input[name="slotId"]').first();
    const slotId = await slot.getAttribute("value");
    await slot.locator("xpath=..").click();
    await page.getByRole("button", { name: "Book a free HR check" }).click();
    await expect(page.getByText("Your HR check is booked.")).toBeVisible();

    const [row] = await sql<{ leadId: string }>('SELECT "leadId" FROM "CallSlot" WHERE id = $1', [slotId]);
    expect(row.leadId).toBeTruthy();

    // The same slot can no longer be taken by anyone else.
    const other = await browser.newPage();
    await other.goto("/en/book");
    await expect(other.locator(`input[value="${slotId}"]`)).toHaveCount(0);
    await other.close();

    await signIn(page, ADMIN, "/admin/leads");
    await expect(page.getByRole("link", { name })).toBeVisible();
    await page.getByRole("link", { name }).click();
    await expect(page.getByText("Padma Knitwear Ltd").first()).toBeVisible();
    await page.getByLabel("Add a note").fill("Called, wants the Labour Act audit.");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Called, wants the Labour Act audit.")).toBeVisible();
    await page.getByRole("button", { name: "Mark won and create client" }).click();
    await page.waitForURL("**/admin/clients/**");
    await expect(page.getByLabel("Company", { exact: true })).toHaveValue("Padma Knitwear Ltd");
  });

  test("forms reject bad input and quietly drop bots", async ({ page }) => {
    await page.goto("/en/contact");
    await page.getByLabel("Full name").fill("Test Person");
    await page.getByLabel("Phone number").fill("abc");
    await page.getByRole("button", { name: "Send my message" }).click();
    await expect(page.getByText("Please enter a valid phone number.")).toBeVisible();

    const botName = `Bot ${Date.now()}`;
    await page.goto("/en/contact");
    await page.getByLabel("Full name").fill(botName);
    await page.getByLabel("Phone number").fill("+8801711000001");
    await page.locator('main input[name="website"]').evaluate((el: HTMLInputElement) => (el.value = "http://spam.example"));
    await page.getByRole("button", { name: "Send my message" }).click();
    await expect(page.getByText("Your message reached us.")).toBeVisible();
    const rows = await sql('SELECT id FROM "Lead" WHERE name = $1', [botName]);
    expect(rows).toHaveLength(0);
  });

  test("templates are gated by email, and the link cannot be guessed", async ({ page }) => {
    await page.goto("/en/templates/labour-act-checklist/view");
    await expect(page).toHaveURL(/\/en\/templates\/labour-act-checklist$/);

    await page.goto("/en/templates/labour-act-checklist/view?sig=forged");
    await expect(page).toHaveURL(/\/en\/templates\/labour-act-checklist$/);

    const email = uniqueEmail("template");
    await page.getByLabel("Full name").fill("Template Reader");
    await page.locator("main").getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "Download free checklist" }).click();
    await page.getByRole("link", { name: "Open the template" }).click();
    await page.waitForURL("**/view?sig=**");
    await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible();
    const rows = await sql('SELECT id FROM "Lead" WHERE email = $1', [email]);
    expect(rows).toHaveLength(1);
  });

  test("the health check scores and saves a lead", async ({ page }) => {
    const email = uniqueEmail("health");
    await page.goto("/en/health-check");
    for (let i = 0; i < 10; i++) {
      await page.locator(`input[name="q${i}"][value="${i < 5 ? "yes" : "no"}"]`).check();
    }
    await page.getByLabel("Full name").fill("Health Check");
    await page.locator("main").getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "See my score" }).click();
    await expect(page.getByText("Your HR health score")).toBeVisible();
    await expect(page.getByText("50 out of 100")).toBeVisible();
    const [lead] = await sql<{ kind: string }>('SELECT kind FROM "Lead" WHERE email = $1', [email]);
    expect(lead.kind).toBe("HEALTH_CHECK");
  });

  test("the newsletter saves a subscriber", async ({ page }) => {
    const email = uniqueEmail("news");
    await page.goto("/en/about");
    await page.locator('input[name="email"]').first().fill(email);
    await page.getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByText("You are subscribed.")).toBeVisible();
    expect(await sql('SELECT id FROM "Subscriber" WHERE email = $1', [email])).toHaveLength(1);
  });
});
