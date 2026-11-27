import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Supabase: migrations need the session connection (port 5432), while the app on Vercel uses the
  // transaction pooler (port 6543) in DATABASE_URL. Locally, without DIRECT_URL, both use DATABASE_URL.
  // Read with process.env, not env(): `prisma generate` runs on every install (Vercel included) and needs no
  // database, so a missing address must not stop it. Commands that do connect fail with a clear message.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
});
