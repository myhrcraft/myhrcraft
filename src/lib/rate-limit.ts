import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * The visitor's IP address as the platform saw it. On Vercel the platform sets x-real-ip itself and a
 * visitor cannot change it. Behind Caddy on a server, the last X-Forwarded-For entry is the one Caddy added.
 */
export async function clientIp(): Promise<string> {
  const list = await headers();
  if (process.env.VERCEL) {
    const real = list.get("x-real-ip")?.trim();
    if (real) return real;
  }
  return list.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
}

// Used only when the database cannot be reached, so a database outage does not open the forms to floods.
const memory = new Map<string, { count: number; resetAt: number }>();

function memoryLimited(key: string, limit: number, windowMs: number, now: number): boolean {
  if (memory.size > 10_000) {
    for (const [entryKey, entry] of memory) if (entry.resetAt < now) memory.delete(entryKey);
  }
  const entry = memory.get(key);
  if (!entry || entry.resetAt < now) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count++;
  return entry.count > limit;
}

/**
 * True once this visitor has used `scope` more than `limit` times in the window. The count lives in the
 * database, so it holds across every Vercel instance. One statement both counts and resets the window,
 * so two requests at the same moment cannot both slip under the limit.
 */
export async function isRateLimited(scope: string, limit = 8, windowMs = 60_000): Promise<boolean> {
  const key = `app:${scope}:${await clientIp()}`;
  const now = Date.now();
  const windowStart = now - windowMs;
  try {
    const [row] = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
      VALUES (${randomUUID()}, ${key}, 1, ${now}::bigint)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."lastRequest" <= ${windowStart}::bigint THEN 1 ELSE "RateLimit"."count" + 1 END,
        "lastRequest" = CASE WHEN "RateLimit"."lastRequest" <= ${windowStart}::bigint THEN ${now}::bigint ELSE "RateLimit"."lastRequest" END
      RETURNING "count"`;
    return Number(row.count) > limit;
  } catch (error) {
    console.error("[rate-limit] database unavailable, counting in memory", error);
    return memoryLimited(key, limit, windowMs, now);
  }
}

/** Deletes counters older than a day. Called by the daily job. */
export async function pruneRateLimits(): Promise<number> {
  const result = await db.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(Date.now() - 86_400_000) } } });
  return result.count;
}
