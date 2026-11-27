import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isRateLimited } from "@/lib/rate-limit";

const schema = z.object({
  cta: z.string().max(100),
  path: z.string().max(300),
  locale: z.string().max(5),
});

export async function POST(request: Request) {
  if (await isRateLimited("track", 60)) return new NextResponse(null, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  await db.ctaEvent.create({ data: parsed.data });
  return new NextResponse(null, { status: 204 });
}
