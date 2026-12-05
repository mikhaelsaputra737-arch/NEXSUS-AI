import { NextResponse } from "next/server";
import { db, databaseConfigured } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!databaseConfigured()) return NextResponse.json({ status: "not_configured", provider: "postgresql", latencyMs: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const started = performance.now();
  try {
    const rows = await db.$queryRaw<Array<{ version: string }>>`SELECT current_setting('server_version') AS version`;
    return NextResponse.json({ status: "connected", provider: "postgresql", version: rows[0]?.version || "unknown", latencyMs: Math.round((performance.now() - started) * 100) / 100 }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "unavailable", provider: "postgresql", latencyMs: Math.round((performance.now() - started) * 100) / 100, error: "Database connection failed; inspect server-side logs." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
