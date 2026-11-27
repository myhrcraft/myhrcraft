import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Supabase: migrations need the session connection (port 5432), while the app on Vercel uses the
  // transaction pooler (port 6543) in DATABASE_URL. Locally, without DIRECT_URL, both use DATABASE_URL.
  datasource: { url: process.env.DIRECT_URL || env("DATABASE_URL") },
});
