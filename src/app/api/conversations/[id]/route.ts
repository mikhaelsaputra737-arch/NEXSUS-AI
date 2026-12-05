import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const paramsSchema = z.object({ id: z.string().uuid() });
const messageSchema = z.object({ role: z.enum(["user", "assistant", "system"]), content: z.string().min(1).max(50_000), attachments: z.unknown().optional(), citations: z.unknown().optional() });

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req); const parsed = paramsSchema.safeParse(await context.params);
    if (!parsed.success) return NextResponse.json({ error: "Invalid conversation id" }, { status: 400 });
    const conversation = await db.conversation.findFirst({ where: { id: parsed.data.id, userId: user.id }, include: { messages: { orderBy: { createdAt: "asc" }, take: 500 } } });
    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    return NextResponse.json({ conversation }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authFailure(error); }
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req); const params = paramsSchema.safeParse(await context.params);
    if (!params.success) return NextResponse.json({ error: "Invalid conversation id" }, { status: 400 });
    const input = messageSchema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Invalid message data" }, { status: 400 });
    const message = await db.$transaction(async (tx) => {
      const conversation = await tx.conversation.findFirst({ where: { id: params.data.id, userId: user.id }, select: { id: true } });
      if (!conversation) return null;
      const created = await tx.message.create({ data: { conversationId: conversation.id, ...input.data } });
      await tx.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });
      return created;
    });
    if (!message) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) { return authFailure(error); }
}
