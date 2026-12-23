import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ok } from "@/lib/api-utils";
import { NextResponse } from "next/server";

export async function GET() {
  const startedAt = Date.now();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return ok({
      status: "ok",
      database: "connected",
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[HEALTH_CHECK_FAILED]", error);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
