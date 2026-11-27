/**
 * UI preview mode: `npm run dev` runs a private database with sample data (see scripts/dev.mjs), so every
 * page can be seen with nothing else installed. Its only effect on the site is the bar and the All pages index.
 *
 * To connect a real database, set UI_PREVIEW="false" in .env and point DATABASE_URL at it.
 * Preview mode can never run in production: Next.js fixes NODE_ENV at build time.
 */
export const PREVIEW = process.env.NODE_ENV !== "production" && process.env.UI_PREVIEW === "true";

/** Sample logins, same rules as scripts/dev.mjs. Only ever shown when PREVIEW is true. */
export function previewAccounts() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  return {
    admin: { label: "Admin", note: "Every admin page", home: "/admin", email: process.env.SEED_ADMIN_EMAIL || "admin@hrcraft.com", password: !adminPassword || adminPassword.startsWith("change-me") ? "Admin-HRCraft-2026!" : adminPassword },
    manager: { label: "Manager", note: "Leads, clients, batches, orders; no finance or roles", home: "/admin", email: "manager@hrcraft.test", password: "Demo-Manager-2026" },
    trainer: { label: "Trainer", note: "Own courses, batches and grading only", home: "/admin", email: "trainer@hrcraft.test", password: "Demo-Trainer-2026" },
    learner: { label: "Learner", note: "The learner dashboard", home: "/en/dashboard", email: "learner@hrcraft.test", password: "Demo-Learner-2026" },
  };
}
