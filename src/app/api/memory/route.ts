import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, authFailure } from "@/lib/nexus/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const createSchema = z.object({ content: z.string().trim().min(1).max(10_000), category: z.string().trim().min(1).max(50).default("general"), projectId: z.string().uuid().optional(), source: z.string().max(200).optional(), consent: z.literal(true) });
const querySchema = z.string().trim().min(1).max(500);

function terms(value: string) { return [...new Set(value.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((part) => part.length > 2))]; }

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req); const query = req.nextUrl.searchParams.get("q"); const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
    if (projectId && !z.string().uuid().safeParse(projectId).success) return NextResponse.json({ error: "Invalid project id" }, { status: 400 });
    if (projectId && !await db.project.findFirst({ where: { id: projectId, userId: user.id }, select: { id: true } })) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const where = { userId: user.id, isActive: true, ...(projectId ? { projectId } : {}) };
    if (query) {
      const parsed = querySchema.safeParse(query); if (!parsed.success) return NextResponse.json({ error: "Invalid search query" }, { status: 400 });
      const tokens = terms(parsed.data);
      // PostgreSQL ILIKE is parameterized by Prisma; this is lexical retrieval, not embedding/vector search.
      const rows = await db.memory.findMany({ where: { ...where, OR: tokens.slice(0, 8).map((token) => ({ content: { contains: token, mode: "insensitive" } })) }, orderBy: { updatedAt: "desc" }, take: 20, select: { id: true, content: true, category: true, projectId: true, source: true, createdAt: true, updatedAt: true } });
      return NextResponse.json({ memories: rows, retrieval: "lexical" }, { headers: { "Cache-Control": "no-store" } });
    }
    const rows = await db.memory.findMany({ where, orderBy: { updatedAt: "desc" }, take: 100, select: { id: true, content: true, category: true, projectId: true, source: true, createdAt: true, updatedAt: true } });
    return NextResponse.json({ memories: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authFailure(error); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req); const input = createSchema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Invalid memory data; explicit consent is required." }, { status: 400 });
    if (input.data.projectId && !await db.project.findFirst({ where: { id: input.data.projectId, userId: user.id }, select: { id: true } })) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const memory = await db.memory.create({ data: { userId: user.id, projectId: input.data.projectId, content: input.data.content, category: input.data.category, source: input.data.source } });
    return NextResponse.json({ memory }, { status: 201 });
  } catch (error) { return authFailure(error); }
}
