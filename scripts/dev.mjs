// `npm run dev`. With UI_PREVIEW="true" in .env it also runs a private Postgres, kept in .localdb/preview and
// filled with sample data, so every page works with nothing else installed. Ctrl+C stops both.
//
//   npm run dev:reset    delete the sample data; the next `npm run dev` builds it again
//
// To use a real database: set UI_PREVIEW="false" in .env. This script then only starts Next.js with DATABASE_URL.

import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, ".localdb", "preview");
const marker = path.join(root, ".localdb", "preview.ready");
const PORT = 5545;
const USER = "hrcraft";
const PASSWORD = "hrcraft";
const DATABASE_URL = `postgresql://${USER}:${PASSWORD}@localhost:${PORT}/hrcraft`;
const nodeBin = (name) => path.join(root, "node_modules", ".bin", process.platform === "win32" ? `${name}.cmd` : name);

function portIsOpen() {
  return new Promise((resolve) => {
    const socket = net.connect(PORT, "127.0.0.1");
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}

/** A database left behind by a closed terminal, stopped using the process id it recorded. */
function stopLeftover() {
  const pidFile = path.join(dataDir, "postmaster.pid");
  if (!existsSync(pidFile)) return;
  try {
    process.kill(Number(readFileSync(pidFile, "utf8").split("\n")[0]));
  } catch {
    // Already gone.
  }
}

function run(command, args, env) {
  // A .cmd file on Windows can only start through a shell, and the project path contains a space.
  const result = spawnSync(`"${command}" ${args.join(" ")}`, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`${path.basename(command)} ${args.join(" ")} failed`);
}

if (process.argv.includes("--reset")) {
  stopLeftover();
  await new Promise((resolve) => setTimeout(resolve, 1500));
  rmSync(dataDir, { recursive: true, force: true });
  rmSync(marker, { force: true });
  console.log("Sample data deleted. The next `npm run dev` builds it again.");
  process.exit(0);
}

let database = null;
const env = {};

if (process.env.UI_PREVIEW === "true") {
  const migrations = readdirSync(path.join(root, "prisma", "migrations"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().join("\n");
  const ready = existsSync(marker) && readFileSync(marker, "utf8") === migrations;
  let running = await portIsOpen();
  if (!ready && running) {
    // Left over from a closed terminal, on an older database layout. The sample data is rebuilt below.
    stopLeftover();
    for (let tries = 0; running && tries < 20; tries++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      running = await portIsOpen();
    }
  }
  if (!ready && !running) rmSync(dataDir, { recursive: true, force: true });

  if (!running) {
    const { default: EmbeddedPostgres } = await import("embedded-postgres");
    // UTF8 is required: the Windows default encoding cannot store Bangla.
    database = new EmbeddedPostgres({ databaseDir: dataDir, user: USER, password: PASSWORD, port: PORT, persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: () => {} });
    if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
      console.log("Preparing sample data for the UI preview (first run only)...");
      await database.initialise();
    }
    await database.start();
    if (!ready) await database.createDatabase("hrcraft");
  }

  env.DATABASE_URL = DATABASE_URL;
  if (!ready) {
    run(nodeBin("prisma"), ["migrate", "deploy"], env);
    run(nodeBin("tsx"), ["prisma/seed.ts"], {
      ...env,
      SEED_DEMO: "true",
      SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL || "admin@hrcraft.com",
      SEED_ADMIN_PASSWORD: !process.env.SEED_ADMIN_PASSWORD || process.env.SEED_ADMIN_PASSWORD.startsWith("change-me") ? "Admin-HRCraft-2026!" : process.env.SEED_ADMIN_PASSWORD,
    });
    writeFileSync(marker, migrations);
  }
  console.log("\n  UI preview: sample data, nothing else needs to be running.");
  console.log("  Every page, one click each: http://localhost:3000/en/preview\n");
}

const next = spawn(`"${nodeBin("next")}" dev`, { stdio: "inherit", shell: true, env: { ...process.env, ...env } });

async function shutDown(code) {
  if (database) await database.stop().catch(() => {});
  process.exit(code ?? 0);
}
process.on("SIGINT", () => shutDown(0));
process.on("SIGTERM", () => shutDown(0));
next.on("exit", (code) => shutDown(code));
