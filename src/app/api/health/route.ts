import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Used by the Docker health check and any uptime monitor.
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "database unavailable" }, { status: 503 });
  }
}
