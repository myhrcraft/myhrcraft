// Works on the live Supabase project, using only the settings in .env.vercel (never .env, which stays
// pointed at this computer's database).
//
//   npm run supabase -- status       which settings are present (values hidden)
//   npm run supabase -- migrate      apply Prisma migrations, then lock Supabase's REST API out of the tables
//   npm run supabase -- storage      create the private file bucket if it is missing
//   npm run supabase -- seed         create the admin account and the 30-day curriculum (never demo data)
//   npm run supabase -- verify       prove the API is locked, the bucket is private and the app can connect
//   npm run supabase -- backup       pg_dump the database into backups/
//   npm run supabase -- restore-check backups/<file>.dump
//                                    restore a backup into the local copy on port 5544 and compare row counts
//   npm run supabase -- setup        migrate + storage + seed + verify, in that order

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.vercel");

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

if (!existsSync(envFile)) fail(".env.vercel is missing. Copy deploy/vercel.env.example to .env.vercel and fill it in.");
const env = dotenv.parse(readFileSync(envFile));

const ca = (() => {
  const source = readFileSync(path.join(root, "src/lib/supabase-ca.ts"), "utf8");
  const match = source.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/);
  if (!match) fail("Supabase root certificate not found in src/lib/supabase-ca.ts");
  return match[0];
})();
const caFile = path.join(tmpdir(), "hrcraft-supabase-ca.crt");
writeFileSync(caFile, ca);

function databaseUrl(name) {
  const value = env[name];
  if (!value) fail(`${name} is not set in .env.vercel.`);
  if (/\[YOUR-PASSWORD\]|:PASSWORD@|REGION/.test(value)) fail(`${name} in .env.vercel still has a placeholder. Paste the real string from Supabase → Connect.`);
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`${name} in .env.vercel is not a valid URL. If the password has symbols like @ # / ?, reset it to letters and digits.`);
  }
  if (!/\.supabase\.(com|co)$/.test(url.hostname)) fail(`${name} does not point at Supabase (${url.hostname}). Refusing to continue.`);
  for (const key of ["sslmode", "sslrootcert", "pgbouncer", "uselibpqcompat", "sslcert", "sslaccept"]) url.searchParams.delete(key);
  return url;
}

function pgClient(name = "DIRECT_URL") {
  const url = databaseUrl(name);
  return new pg.Client({ connectionString: url.toString(), ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10_000 });
}

function run(command, args, extraEnv = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env, ...extraEnv },
  });
  if (result.status !== 0) fail(`${command} ${args.join(" ")} failed.`);
}

function pgBin(tool) {
  const base = "C:\\Program Files\\PostgreSQL";
  if (process.platform === "win32" && existsSync(base)) {
    const versions = readdirSync(base).filter((name) => /^\d+$/.test(name)).sort((a, b) => Number(b) - Number(a));
    for (const version of versions) {
      const candidate = path.join(base, version, "bin", `${tool}.exe`);
      if (existsSync(candidate)) return candidate;
    }
  }
  return tool;
}

const mask = (value) => (value ? `set (${value.length} characters)` : "missing");

async function status() {
  const names = [
    "DATABASE_URL", "DIRECT_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SITE_URL", "BETTER_AUTH_URL", "BETTER_AUTH_SECRET", "APP_SECRET", "CRON_SECRET",
    "SEED_ADMIN_EMAIL", "SEED_ADMIN_PASSWORD", "PAYMENT_PROVIDER", "SMTP_HOST",
  ];
  for (const name of names) console.log(`${name.padEnd(28)} ${mask(env[name])}`);
}

async function migrate() {
  const direct = databaseUrl("DIRECT_URL");
  if (direct.port === "6543") fail("DIRECT_URL uses port 6543 (transaction pooler). Migrations need the session pooler on port 5432.");
  databaseUrl("DATABASE_URL");
  // Prisma's migration engine checks the certificate against the pinned Supabase root.
  const migrateUrl = new URL(direct);
  migrateUrl.searchParams.set("sslmode", "require");
  migrateUrl.searchParams.set("sslcert", caFile);
  migrateUrl.searchParams.set("sslaccept", "strict");
  const migrateEnv = { DIRECT_URL: migrateUrl.toString() };

  // Tables made by pasting the migration SQL into Supabase's SQL editor have no Prisma history, and
  // `migrate deploy` would then try to create them again. If they match the schema exactly, record the
  // migrations as applied; if not, stop and show the difference.
  const probe = pgClient();
  await probe.connect();
  const { rows: [found] } = await probe.query(`SELECT to_regclass('public."User"') AS users, to_regclass('public._prisma_migrations') AS history`);
  await probe.end();
  if (found.users && !found.history) {
    console.log("→ Tables exist without migration history (made in the SQL editor). Comparing them with the schema");
    const diff = spawnSync("npx", ["prisma", "migrate", "diff", "--from-config-datasource", "--to-schema", "prisma/schema.prisma", "--exit-code"], {
      cwd: root, stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env, ...migrateEnv },
    });
    if (diff.status === 2) fail("The live tables differ from prisma/schema.prisma (see above). Nothing was changed. Send this output to your developer.");
    if (diff.status !== 0) fail("Could not compare the live tables with the schema.");
    const names = readdirSync(path.join(root, "prisma/migrations"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
    for (const name of names) run("npx", ["prisma", "migrate", "resolve", "--applied", name], migrateEnv);
    console.log(`✔ Tables match the schema; ${names.length} migrations recorded as applied`);
  }

  console.log("→ Applying migrations");
  run("npx", ["prisma", "migrate", "deploy"], migrateEnv);

  console.log("→ Locking Supabase's REST API out of the app's tables");
  const client = pgClient();
  await client.connect();
  await client.query(readFileSync(path.join(root, "prisma/supabase-lockdown.sql"), "utf8"));
  await client.end();
  console.log("✔ Migrations applied and API locked");
}

function storageRequest(pathname, init = {}) {
  const base = env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) fail("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.vercel.");
  return fetch(`${base}/storage/v1${pathname}`, {
    ...init,
    headers: { authorization: `Bearer ${key}`, apikey: key, "content-type": "application/json", ...init.headers },
  });
}

const bucketName = () => env.SUPABASE_STORAGE_BUCKET || "hrcraft-private";

async function storage() {
  const bucket = bucketName();
  const settings = {
    public: false,
    file_size_limit: 10 * 1024 * 1024,
    allowed_mime_types: [
      "application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/png", "image/jpeg", "text/plain", "text/plain;charset=utf-8",
    ],
  };
  const existing = await storageRequest(`/bucket/${bucket}`);
  if (existing.ok) {
    const response = await storageRequest(`/bucket/${bucket}`, { method: "PUT", body: JSON.stringify({ id: bucket, ...settings }) });
    if (!response.ok) fail(`Could not update bucket ${bucket}: ${response.status} ${await response.text()}`);
    console.log(`✔ Bucket ${bucket} exists and is private`);
    return;
  }
  const response = await storageRequest("/bucket", { method: "POST", body: JSON.stringify({ id: bucket, name: bucket, ...settings }) });
  if (!response.ok) fail(`Could not create bucket ${bucket}: ${response.status} ${await response.text()}`);
  console.log(`✔ Private bucket ${bucket} created`);
}

async function seed() {
  databaseUrl("DATABASE_URL");
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) fail("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env.vercel.");
  if (env.SEED_ADMIN_PASSWORD.length < 14) fail("SEED_ADMIN_PASSWORD must be at least 14 characters for the live site.");
  console.log("→ Seeding the admin account and curriculum (no demo data)");
  run("npx", ["tsx", "prisma/seed.ts"], {
    DATABASE_URL: databaseUrl("DIRECT_URL").toString(),
    SEED_DEMO: "false",
    UI_PREVIEW: "false",
  });
}

async function verify() {
  let failed = 0;
  const check = (ok, message) => {
    console.log(`${ok ? "✔" : "✖"} ${message}`);
    if (!ok) failed++;
  };

  // 1. The app's own connection: transaction pooler, verified TLS.
  const app = pgClient("DATABASE_URL");
  try {
    await app.connect();
    const { rows } = await app.query("SELECT current_user, version()");
    check(true, `App connection works over verified TLS as ${rows[0].current_user}`);
  } catch (error) {
    check(false, `App connection failed: ${error.message}`);
  } finally {
    await app.end().catch(() => {});
  }

  // 2. Every table has row level security and no API role holds rights on it.
  const client = pgClient();
  await client.connect();
  const noRls = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity");
  check(noRls.rowCount === 0, noRls.rowCount === 0 ? "Row level security is on for every table" : `Tables without row level security: ${noRls.rows.map((row) => row.tablename).join(", ")}`);
  const grants = await client.query(
    "SELECT DISTINCT grantee, table_name FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')",
  );
  check(grants.rowCount === 0, grants.rowCount === 0 ? "The anon, authenticated and service_role API roles have no rights on any table" : `API roles still have rights: ${grants.rows.map((row) => `${row.grantee}→${row.table_name}`).join(", ")}`);
  const tables = await client.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'");
  const migrations = await client.query(`SELECT count(*)::int AS n FROM "_prisma_migrations" WHERE finished_at IS NOT NULL`).catch(() => ({ rows: [{ n: 0 }] }));
  check(tables.rows[0].n >= 50, `${tables.rows[0].n} tables, ${migrations.rows[0].n} migrations applied`);
  const admins = await client.query(`SELECT count(*)::int AS n FROM "User" WHERE role = 'ADMIN'`).catch(() => ({ rows: [{ n: 0 }] }));
  check(admins.rows[0].n > 0, `${admins.rows[0].n} admin account(s)`);
  const demo = await client.query(`SELECT count(*)::int AS n FROM "User" WHERE email LIKE '%@hrcraft.test'`).catch(() => ({ rows: [{ n: 0 }] }));
  check(demo.rows[0].n === 0, demo.rows[0].n === 0 ? "No demo logins in the live database" : `${demo.rows[0].n} demo logins with known passwords are in the live database`);
  await client.end();

  // 3. From the outside, with the public anon key, the REST API returns nothing.
  const base = env.SUPABASE_URL?.replace(/\/+$/, "");
  const anon = env.SUPABASE_ANON_KEY;
  if (base && anon) {
    for (const table of ["User", "Account", "Session", "Order"]) {
      const response = await fetch(`${base}/rest/v1/${table}?select=*&limit=1`, { headers: { apikey: anon, authorization: `Bearer ${anon}` } });
      const body = await response.text();
      const leaked = response.ok && body.trim() !== "[]";
      check(!leaked, `REST API with the anon key, table ${table}: ${response.status}${leaked ? " — DATA RETURNED" : ", no data"}`);
    }
  } else {
    check(false, "SUPABASE_ANON_KEY is not in .env.vercel, so the REST API could not be tested from outside");
  }

  // 4. The bucket exists and refuses anonymous reads.
  const bucket = bucketName();
  const info = await storageRequest(`/bucket/${bucket}`);
  const details = info.ok ? await info.json() : null;
  check(details?.public === false, details ? `Bucket ${bucket} is private` : `Bucket ${bucket} is missing (run: npm run supabase -- storage)`);
  if (details && base) {
    const probe = `verify/${Date.now()}.txt`;
    const put = await storageRequest(`/object/${bucket}/${probe}`, { method: "POST", body: "check", headers: { "content-type": "text/plain" } });
    const publicRead = await fetch(`${base}/storage/v1/object/public/${bucket}/${probe}`);
    const anonRead = anon ? await fetch(`${base}/storage/v1/object/${bucket}/${probe}`, { headers: { apikey: anon, authorization: `Bearer ${anon}` } }) : null;
    check(put.ok, `Server can write to the bucket (${put.status})`);
    check(!publicRead.ok, `Public link to a private file is refused (${publicRead.status})`);
    if (anonRead) check(!anonRead.ok, `Anon key cannot read a private file (${anonRead.status})`);
    await storageRequest(`/object/${bucket}`, { method: "DELETE", body: JSON.stringify({ prefixes: [probe] }) });
  }

  if (failed) fail(`${failed} check(s) failed.`);
  console.log("\n✔ All checks passed");
}

function backup() {
  const url = databaseUrl("DIRECT_URL");
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.set("sslrootcert", caFile);
  mkdirSync(path.join(root, "backups"), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
  const file = path.join("backups", `hrcraft-${stamp}.dump`);
  console.log(`→ Backing up to ${file}`);
  const result = spawnSync(pgBin("pg_dump"), ["--format=custom", "--no-owner", "--no-privileges", "--schema=public", `--file=${file}`, url.toString()], { cwd: root, stdio: "inherit" });
  if (result.status !== 0) fail("pg_dump failed. Install PostgreSQL 17 or newer on this computer.");
  console.log(`✔ Backup written: ${file}`);
  return file;
}

async function restoreCheck(file) {
  if (!file || !existsSync(path.resolve(root, file))) fail("Give the backup file: npm run supabase -- restore-check backups/<file>.dump");
  const local = { host: "localhost", port: 5544, user: "hrcraft", password: "hrcraft" };
  const admin = new pg.Client({ ...local, database: "postgres" });
  try {
    await admin.connect();
  } catch {
    fail("The local database on port 5544 is not running. Start it with: npm run local");
  }
  await admin.query("DROP DATABASE IF EXISTS hrcraft_restore_check");
  await admin.query("CREATE DATABASE hrcraft_restore_check");
  await admin.end();

  console.log("→ Restoring into the local database hrcraft_restore_check");
  const result = spawnSync(pgBin("pg_restore"), ["--no-owner", "--no-privileges", "--exit-on-error", "-h", "localhost", "-p", "5544", "-U", "hrcraft", "-d", "hrcraft_restore_check", path.resolve(root, file)], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, PGPASSWORD: local.password },
  });
  if (result.status !== 0) fail("pg_restore failed.");

  const count = async (client) => {
    const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
    const counts = {};
    for (const { tablename } of rows) {
      counts[tablename] = (await client.query(`SELECT count(*)::int AS n FROM public."${tablename}"`)).rows[0].n;
    }
    return counts;
  };
  const restored = new pg.Client({ ...local, database: "hrcraft_restore_check" });
  await restored.connect();
  const after = await count(restored);
  await restored.end();
  const live = pgClient();
  await live.connect();
  const before = await count(live);
  await live.end();

  // RateLimit and Session change by the minute on a live site, so they may differ slightly.
  const volatile = new Set(["RateLimit", "Session", "Verification", "CtaEvent"]);
  const mismatches = Object.keys(before).filter((table) => !volatile.has(table) && before[table] !== after[table]);
  const rows = Object.values(after).reduce((sum, n) => sum + n, 0);
  if (mismatches.length) fail(`Row counts differ for: ${mismatches.map((table) => `${table} (live ${before[table]}, restored ${after[table]})`).join(", ")}`);
  console.log(`✔ Restore works: ${Object.keys(after).length} tables, ${rows} rows, counts match the live database`);
}

const [command, argument] = process.argv.slice(2);
const commands = {
  status,
  migrate,
  storage,
  seed,
  verify,
  backup: async () => backup(),
  "restore-check": () => restoreCheck(argument),
  setup: async () => {
    await migrate();
    await storage();
    await seed();
    await verify();
  },
};
if (!commands[command]) fail(`Unknown command "${command ?? ""}". Use one of: ${Object.keys(commands).join(", ")}`);
await commands[command]();
