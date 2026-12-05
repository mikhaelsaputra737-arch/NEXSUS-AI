import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const schema = z.object({ name: z.string().trim().min(1).max(120), description: z.string().max(2000).optional(), context: z.string().max(20_000).optional(), metadata: z.unknown().optional() });

export async function GET(req: NextRequest) {
  try { const user = await requireUser(req); const projects = await db.project.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, take: 100, select: { id: true, name: true, description: true, context: true, createdAt: true, updatedAt: true } }); return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } }); }
  catch (error) { return authFailure(error); }
}

export async function POST(req: NextRequest) {
  try { const user = await requireUser(req); const input = schema.safeParse(await req.json()); if (!input.success) return NextResponse.json({ error: "Invalid project data" }, { status: 400 }); const project = await db.project.create({ data: { userId: user.id, ...input.data } }); return NextResponse.json({ project }, { status: 201 }); }
  catch (error) { return authFailure(error); }
}
