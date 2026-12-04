import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { query?: string; num?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const query = (body.query || "").trim();
  if (!query) {
    return NextResponse.json({ error: "Query diperlukan" }, { status: 400 });
  }

  const num =
    typeof body.num === "number" && body.num > 0 && body.num <= 10
      ? body.num
      : 5;

  let zai;
  try {
    zai = await ZAI.create();
  } catch {
    return NextResponse.json(
      { error: "Layanan AI tidak tersedia" },
      { status: 503 }
    );
  }

  try {
    const results = await zai.functions.invoke("web_search", {
      query,
      num,
    });

    if (!Array.isArray(results)) {
      return NextResponse.json(
        { error: "Format hasil pencarian tidak valid" },
        { status: 502 }
      );
    }

    const cleaned = results.map((r: any) => ({
      title: r.name || r.title || "",
      url: r.url || "",
      snippet: r.snippet || "",
      host: r.host_name || "",
      date: r.date || "",
    }));

    return NextResponse.json({ success: true, query, results: cleaned });
  } catch (err: any) {
    console.error("Web search error:", err);
    return NextResponse.json(
      { error: err?.message || "Pencarian web gagal" },
      { status: 502 }
    );
  }
}
