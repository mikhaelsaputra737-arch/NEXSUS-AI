import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const idSchema = z.string().uuid();
const updateSchema = z.object({ content: z.string().trim().min(1).max(10_000).optional(), category: z.string().trim().min(1).max(50).optional(), isActive: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0);

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req); const { id } = await context.params; if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid memory id" }, { status: 400 });
    const input = updateSchema.safeParse(await req.json()); if (!input.success) return NextResponse.json({ error: "Invalid memory update" }, { status: 400 });
    const exists = await db.memory.findFirst({ where: { id, userId: user.id }, select: { id: true } }); if (!exists) return NextResponse.json({ error: "Memory not found" }, { status: 404 });
    return NextResponse.json({ memory: await db.memory.update({ where: { id }, data: input.data }) });
  } catch (error) { return authFailure(error); }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(req); const { id } = await context.params; if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid memory id" }, { status: 400 });
    const result = await db.memory.deleteMany({ where: { id, userId: user.id } });
    if (!result.count) return NextResponse.json({ error: "Memory not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) { return authFailure(error); }
}
