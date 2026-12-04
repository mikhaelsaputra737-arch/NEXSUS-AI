import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_SIZES = new Set([
  "1024x1024",
  "768x1344",
  "864x1152",
  "1344x768",
  "1152x864",
  "1440x720",
  "720x1440",
]);

export async function POST(req: NextRequest) {
  let body: { prompt?: string; size?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body.prompt || "").trim();
  if (!prompt) {
    return NextResponse.json({ error: "Prompt diperlukan" }, { status: 400 });
  }

  const size = VALID_SIZES.has(body.size || "") ? body.size! : "1024x1024";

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
    const response = await zai.images.generations.create({
      prompt,
      size: size as any,
    });

    const base64 = response?.data?.[0]?.base64;
    if (!base64) {
      return NextResponse.json(
        { error: "Gambar gagal dibuat" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      base64,
      dataUrl: `data:image/png;base64,${base64}`,
      size,
    });
  } catch (err: any) {
    console.error("Image generation error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal membuat gambar" },
      { status: 502 }
    );
  }
}
