import { X509Certificate, createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { connectionOptions } from "./db-url";
import { productionProblems } from "./env";
import { SUPABASE_ROOT_CA } from "./supabase-ca";

const secret = "x".repeat(40);
const good = {
  DATABASE_URL: "postgresql://postgres.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres",
  BETTER_AUTH_SECRET: secret,
  APP_SECRET: `${secret}-app`,
  CRON_SECRET: "c".repeat(32),
  BETTER_AUTH_URL: "https://example.com",
  NEXT_PUBLIC_SITE_URL: "https://example.com",
  SUPABASE_URL: "https://ref.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "key",
  PAYMENT_PROVIDER: "sslcommerz",
  SSLCOMMERZ_STORE_ID: "id",
  SSLCOMMERZ_STORE_PASSWORD: "pw",
  SMTP_HOST: "smtp.example.com",
  VERCEL: "1",
};
const errors = (env: Record<string, string | undefined>) =>
  productionProblems(env).filter((problem) => problem.level === "error").map((problem) => problem.message);

describe("production start-up check", () => {
  it("passes a complete live configuration", () => {
    expect(productionProblems(good)).toEqual([]);
  });

  it("refuses guessable or reused secrets on a live domain", () => {
    expect(errors({ ...good, BETTER_AUTH_SECRET: "change-me-to-a-long-random-string-0000000" })).toHaveLength(1);
    expect(errors({ ...good, APP_SECRET: "short" })).toHaveLength(1);
    expect(errors({ ...good, APP_SECRET: good.BETTER_AUTH_SECRET })).toHaveLength(1);
  });

  it("refuses plain http, a localhost database on Vercel, and secrets named NEXT_PUBLIC_", () => {
    expect(errors({ ...good, BETTER_AUTH_URL: "http://example.com" })).toHaveLength(1);
    expect(errors({ ...good, DATABASE_URL: "postgresql://u:p@localhost:5544/db" })).toHaveLength(1);
    expect(errors({ ...good, NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "key" })).toHaveLength(1);
  });

  it("only warns on localhost, so a production build can be tested on this computer", () => {
    const local = { ...good, VERCEL: undefined, BETTER_AUTH_URL: "http://localhost:3000", NEXT_PUBLIC_SITE_URL: "http://localhost:3000", BETTER_AUTH_SECRET: "weak", DATABASE_URL: "postgresql://u:p@localhost:5544/db" };
    expect(errors(local)).toEqual([]);
    expect(productionProblems(local).some((problem) => problem.message.startsWith("BETTER_AUTH_SECRET"))).toBe(true);
  });
});

describe("database connection", () => {
  it("leaves a local database alone", () => {
    expect(connectionOptions("postgresql://u:p@localhost:5544/db")).toEqual({ connectionString: "postgresql://u:p@localhost:5544/db" });
  });

  it("verifies Supabase's certificate and drops sslmode, which would override that", () => {
    const options = connectionOptions("postgresql://postgres.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true");
    expect(options.connectionString).toBe("postgresql://postgres.ref:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres");
    expect(options.ssl).toEqual({ ca: SUPABASE_ROOT_CA, rejectUnauthorized: true });
  });

  it("verifies any other remote database against the system's trusted roots", () => {
    expect(connectionOptions("postgresql://u:p@db.example.com:5432/db").ssl).toEqual({ rejectUnauthorized: true });
  });

  it("pins the real Supabase root certificate", () => {
    const certificate = new X509Certificate(SUPABASE_ROOT_CA);
    expect(certificate.subject).toContain("CN=Supabase Root 2021 CA");
    expect(certificate.fingerprint256).toBe("80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA");
    expect(new Date(certificate.validTo).getTime()).toBeGreaterThan(Date.now());
  });
});

describe("Supabase API lockdown", () => {
  const root = path.resolve(import.meta.dirname, "../..");
  const lockdown = readFileSync(path.join(root, "prisma/supabase-lockdown.sql"), "utf8");

  it("ships the same SQL in the migration and in the file re-applied after each deploy", () => {
    const migration = readFileSync(path.join(root, "prisma/migrations/20261122090100_supabase_lockdown/migration.sql"), "utf8");
    expect(createHash("sha256").update(migration).digest("hex")).toBe(createHash("sha256").update(lockdown).digest("hex"));
  });

  it("turns on row level security and revokes the API roles, now and for future tables", () => {
    expect(lockdown).toContain("ENABLE ROW LEVEL SECURITY");
    expect(lockdown).toContain("REVOKE ALL ON ALL TABLES IN SCHEMA public");
    expect(lockdown).toContain("ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES");
    expect(lockdown).toMatch(/'anon', 'authenticated', 'service_role'/);
  });

  it("exists as a migration, so a fresh database is locked from its first deploy", () => {
    const migrations = readdirSync(path.join(root, "prisma/migrations")).filter((name) => /^\d/.test(name)).sort();
    const lockdownAt = migrations.indexOf("20261122090100_supabase_lockdown");
    // Later migrations are fine: `npm run supabase:migrate` re-applies the lockdown, and new tables get
    // no API rights from the default privileges. This test only guards against the file going missing.
    expect(lockdownAt).toBeGreaterThan(-1);
  });
});
