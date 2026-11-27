import { expect, test } from "@playwright/test";
import { sql } from "./helpers";

test.describe("public site and SEO", () => {
  for (const locale of ["en", "bn"]) {
    test(`home page renders in ${locale} with SEO tags`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("h1")).toBeVisible();

      const title = await page.title();
      expect(title.length).toBeGreaterThan(5);
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description!.length).toBeLessThanOrEqual(155);

      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="bn"]')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${locale}$`));

      const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(ld.join(" ")).toContain('"Organization"');
    });
  }

  test("search engines get real HTML, not an empty shell", async ({ request }) => {
    const html = await (await request.get("/en/consultancy")).text();
    expect(html).toContain("HR consultancy for companies in Bangladesh");
    expect(html).toContain("Labour Act audit");
  });

  test("metadata is in the head on database-driven pages, for crawlers and link previews", async ({ request }) => {
    for (const path of ["/en/courses/hr-generalist", "/en/blog/final-settlement-checklist", "/bn/offline-courses/hr-essentials-dhaka"]) {
      const html = await (await request.get(path)).text();
      const head = html.slice(0, html.indexOf("</head>"));
      expect(head, path).toContain('name="description"');
      expect(head, path).toContain('rel="canonical"');
      expect(head, path).toContain("<title>");
    }
  });

  test("every public page responds without errors", async ({ request }) => {
    const paths = ["", "/consultancy", "/consultancy/labour-act-audit", "/sme-plans", "/book", "/health-check", "/courses", "/courses/hr-generalist", "/courses/hr-generalist/preview", "/offline-courses", "/offline-courses/hr-essentials-dhaka", "/30-day-certification", "/30-day-certification/day-1", "/practice", "/practice/net-pay-calculation", "/leaderboard", "/certification-exam", "/blog", "/blog/final-settlement-checklist", "/authors/demo-trainer", "/templates", "/templates/labour-act-checklist", "/verify", "/about", "/contact", "/privacy", "/terms", "/refund", "/quality-policy", "/search?q=payroll", "/sign-in", "/sign-up"];
    for (const locale of ["en", "bn"]) {
      for (const path of paths) {
        const response = await request.get(`/${locale}${path}`);
        expect(response.status(), `/${locale}${path}`).toBe(200);
      }
    }
  });

  test("structured data matches each page type", async ({ request }) => {
    const expected: Record<string, string> = {
      "/en/courses/hr-generalist": '"Course"',
      "/en/offline-courses/hr-essentials-dhaka": '"EducationEvent"',
      "/en/blog/final-settlement-checklist": '"Article"',
      "/en/consultancy/hr-manual": '"FAQPage"',
      "/en/consultancy": '"BreadcrumbList"',
    };
    for (const [path, type] of Object.entries(expected)) {
      const html = await (await request.get(path)).text();
      expect(html, path).toContain(type);
    }
  });

  test("sitemap and robots are correct", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/en/courses/hr-generalist");
    expect(sitemap).toContain("/bn/blog/final-settlement-checklist");
    expect(sitemap).not.toContain("/verify/HC-");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap:");
  });

  test("language switch keeps the same page, and / redirects by language", async ({ page, context }) => {
    await page.goto("/en/consultancy");
    await page.getByRole("link", { name: "Read this page in Bangla" }).click();
    await page.waitForURL("**/bn/consultancy");
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "hrcraft_locale")?.value).toBe("bn");
    await page.goto("/");
    await expect(page).toHaveURL(/\/bn$/);
  });

  test("no em dashes or leftover test strings in visible copy", async ({ request }) => {
    for (const path of ["/en", "/bn", "/en/consultancy", "/en/30-day-certification", "/en/certification-exam", "/bn/30-day-certification"]) {
      const html = await (await request.get(path)).text();
      const visible = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
      expect(visible, path).not.toContain("—");
      expect(visible, path).not.toMatch(/lorem ipsum/i);
      expect(visible, path).not.toContain("undefined");
    }
  });

  test("trust sections stay hidden when there is no real proof", async ({ request }) => {
    const [{ count }] = await sql<{ count: string }>('SELECT count(*) FROM "Testimonial" WHERE published');
    if (Number(count) === 0) {
      const html = await (await request.get("/en")).text();
      expect(html).not.toContain("What clients and learners say");
      expect(html).not.toContain("MYHRCRAFT in numbers");
    }
  });

  test("unknown pages return a real 404", async ({ request }) => {
    expect((await request.get("/en/this-does-not-exist")).status()).toBe(404);
    expect((await request.get("/en/courses/nope")).status()).toBe(404);
    expect((await request.get("/en/verify/HC-0000-NOPE")).status()).toBe(200);
  });

  test("CTA clicks are recorded", async ({ page }) => {
    const before = await sql<{ count: string }>(`SELECT count(*) FROM "CtaEvent" WHERE cta = 'home_book_check'`);
    await page.goto("/en");
    await page.locator('[data-cta="home_book_check"]').first().click();
    await page.waitForURL("**/en/book");
    await expect.poll(async () => {
      const [{ count }] = await sql<{ count: string }>(`SELECT count(*) FROM "CtaEvent" WHERE cta = 'home_book_check'`);
      return Number(count);
    }).toBeGreaterThan(Number(before[0].count));
  });
});
