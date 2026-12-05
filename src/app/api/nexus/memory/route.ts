import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const globalStore = globalThis as typeof globalThis & {
  __nexusMemories?: Map<string, Array<{ id: string; content: string; category: string; createdAt: number; projectId?: string }>>;
};
const memories = globalStore.__nexusMemories ??= new Map();

function ownerKey(req: NextRequest) {
  // Replace with authenticated subject/session claim in production.
  const session = req.cookies.get("nexus-session")?.value;
  return session ? `session:${session}` : `anon:${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local"}`;
}

function tokenize(value: string) {
  return new Set(value.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((t) => t.length >= 3));
}

export async function GET(req: NextRequest) {
  const owner = ownerKey(req);
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const items = (memories.get(owner) || []).filter((m) => !projectId || m.projectId === projectId);
  return NextResponse.json({ success: true, memory: items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  let body: { content?: string; category?: string; projectId?: string; query?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const owner = ownerKey(req);
  if (body.query !== undefined) {
    const query = (body.query || "").trim().slice(0, 500);
    if (!query) return NextResponse.json({ error: "Query diperlukan" }, { status: 400 });
    const terms = tokenize(query);
    const matches = (memories.get(owner) || [])
      .filter((m) => !body.projectId || m.projectId === body.projectId)
      .map((m) => {
        const recordTerms = tokenize(m.content);
        let overlap = 0;
        for (const term of terms) if (recordTerms.has(term)) overlap += 1;
        return { ...m, score: terms.size ? overlap / terms.size : 0 };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt)
      .slice(0, 10);
    return NextResponse.json({ success: true, matches: matches.map(({ score, ...m }) => ({ ...m, score })) }, { headers: { "Cache-Control": "no-store" } });
  }

  const content = (body.content || "").trim().slice(0, 10_000);
  if (!content) return NextResponse.json({ error: "Content diperlukan" }, { status: 400 });
  const item = { id: crypto.randomUUID(), content, category: (body.category || "general").slice(0, 50), projectId: body.projectId?.slice(0, 100), createdAt: Date.now() };
  const items = memories.get(owner) || [];
  items.unshift(item);
  memories.set(owner, items.slice(0, 500));
  return NextResponse.json({ success: true, memory: item }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const owner = ownerKey(req);
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    const items = (memories.get(owner) || []).filter((m) => m.id !== id);
    memories.set(owner, items);
  } else {
    memories.delete(owner);
  }
  return NextResponse.json({ success: true });
}
