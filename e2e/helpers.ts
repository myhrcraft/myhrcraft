import "dotenv/config";
import { expect, type Locator, type Page } from "@playwright/test";
import pg from "pg";

export const ADMIN = { email: process.env.SEED_ADMIN_EMAIL!, password: process.env.SEED_ADMIN_PASSWORD! };
export const TRAINER = { email: "trainer@hrcraft.test", password: "Demo-Trainer-2026" };
export const ASSESSOR = { email: "assessor@hrcraft.test", password: "Demo-Assessor-2026" };
export const MANAGER = { email: "manager@hrcraft.test", password: "Demo-Manager-2026" };

/** Direct database access, only to look up answers and arrange dates the UI cannot set. */
export async function sql<T extends pg.QueryResultRow>(query: string, params: unknown[] = []): Promise<T[]> {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return (await client.query<T>(query, params)).rows;
  } finally {
    await client.end();
  }
}

export function uniqueEmail(prefix = "learner") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@e2e.test`;
}

/** The auth limiter allows 3 attempts per 10 seconds per IP, and every test shares one IP. */
export async function submitUntilNavigated(page: Page, button: Locator, url: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await button.click();
    try {
      await page.waitForURL(url, { timeout: 13_000 });
      return;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

export async function signUp(page: Page, name: string, email: string, password = "Testing-Pass-2026", next = "/en/dashboard") {
  await page.goto(`/en/sign-up?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Full name").fill(name);
  await page.locator("main").getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await submitUntilNavigated(page, page.getByRole("button", { name: "Create my account" }), `**${next.split("?")[0]}**`);
}

export async function signIn(page: Page, user: { email: string; password: string }, next = "/en/dashboard") {
  await page.goto(`/en/sign-in?next=${encodeURIComponent(next)}`);
  await page.locator("main").getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await submitUntilNavigated(page, page.getByRole("button", { name: "Sign in", exact: true }), `**${next}**`);
}

export async function signOut(page: Page) {
  await page.goto("/en/dashboard");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/en$/);
}

/** Completes the local test gateway. */
export async function payWithMock(page: Page, result: "Pay" | "Fail" | "Cancel" = "Pay") {
  await page.waitForURL("**/api/payments/mock**");
  await expect(page.getByRole("heading", { name: "Test payment gateway" })).toBeVisible();
  await page.getByRole("button", { name: result, exact: true }).click();
  await page.waitForURL("**/checkout/result**");
}
