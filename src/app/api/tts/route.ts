import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LEN = 1000;

/**
 * Trim text to <= 1000 chars on whole sentences to stay within the TTS limit.
 */
function clampText(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_LEN) return clean;
  const slice = clean.slice(0, MAX_LEN);
  const lastStop = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("! "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf("\n")
  );
  return lastStop > 200 ? slice.slice(0, lastStop + 1) : slice;
}

export async function POST(req: NextRequest) {
  let body: { text?: string; voice?: string; speed?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = clampText(body.text || "");
  if (!text) {
    return NextResponse.json({ error: "Teks diperlukan" }, { status: 400 });
  }

  const voice = body.voice || "tongtong";
  const speed =
    typeof body.speed === "number" && body.speed >= 0.5 && body.speed <= 2.0
      ? body.speed
      : 1.0;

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
    const response: any = await zai.audio.tts.create({
      input: text,
      voice,
      speed,
      response_format: "wav",
      stream: false,
    });

    if (!response || typeof response.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Format respons TTS tidak valid" },
        { status: 502 }
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(arrayBuffer));

    if (!buffer || buffer.length === 0) {
      return NextResponse.json(
        { error: "Audio kosong dari layanan TTS" },
        { status: 502 }
      );
    }

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (err: any) {
    console.error("TTS error:", err);
    return NextResponse.json(
      { error: err?.message || "Synthesis suara gagal" },
      { status: 502 }
    );
  }
}
