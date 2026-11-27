import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { connectionOptions } from "@/lib/db-url";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Each Vercel instance keeps its own pool, and Supabase's pooler shares a fixed number of connections
// between all of them, so instances stay small there.
const defaultPoolSize = process.env.VERCEL ? 3 : 10;

function create() {
  const adapter = new PrismaPg({
    ...connectionOptions(process.env.DATABASE_URL),
    // The pg driver has no connect timeout by default; fail fast instead of hanging requests.
    connectionTimeoutMillis: 5_000,
    max: Number(process.env.DATABASE_POOL_SIZE ?? defaultPoolSize),
  });
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? create();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
