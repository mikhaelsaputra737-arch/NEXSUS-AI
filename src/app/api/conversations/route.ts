import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const createSchema = z.object({ title: z.string().trim().min(1).max(200).default("New conversation"), projectId: z.string().uuid().optional() });
const messageSchema = z.object({ role: z.enum(["user", "assistant", "system"]), content: z.string().min(1).max(50_000), attachments: z.unknown().optional(), citations: z.unknown().optional() });

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const items = await db.conversation.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, take: 100, select: { id: true, title: true, projectId: true, status: true, createdAt: true, updatedAt: true, _count: { select: { messages: true } } } });
    return NextResponse.json({ conversations: items }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authFailure(error); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req); const input = createSchema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Invalid conversation data" }, { status: 400 });
    if (input.data.projectId) {
      const project = await db.project.findFirst({ where: { id: input.data.projectId, userId: user.id }, select: { id: true } });
      if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const conversation = await db.conversation.create({ data: { userId: user.id, ...input.data } });
    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) { return authFailure(error); }
}
