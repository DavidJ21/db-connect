import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  let dbStatus: "ok" | "error" = "error";

  try {
    await db.$queryRaw`SELECT 1`;
    dbStatus = "ok";
  } catch {
    // DB unreachable — return degraded status, not a 500
  }

  return NextResponse.json({
    status: dbStatus === "ok" ? "ok" : "degraded",
    db: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
