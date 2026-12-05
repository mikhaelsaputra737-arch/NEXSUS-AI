import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const runs = await db.taskRun.findMany({ where: { conversation: { userId: user.id } }, orderBy: { startedAt: "desc" }, take: 100, select: { id: true, taskType: true, moduleKey: true, status: true, providerKey: true, modelKey: true, fallbackUsed: true, latencyMs: true, errorCode: true, startedAt: true, completedAt: true } });
    return NextResponse.json({ runs }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authFailure(error); }
}
