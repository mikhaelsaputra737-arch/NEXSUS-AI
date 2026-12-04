import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";

  let base64 = "";
  let mime = "audio/wav";

  if (contentType.includes("application/json")) {
    let body: { audio?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const dataUrl = body.audio || "";
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { error: "Audio base64 tidak valid" },
        { status: 400 }
      );
    }
    mime = match[1];
    base64 = match[2];
  } else {
    // Raw binary upload
    const arrayBuf = await req.arrayBuffer();
    if (arrayBuf.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "File audio terlalu besar (maks 25 MB)" },
        { status: 413 }
      );
    }
    base64 = Buffer.from(new Uint8Array(arrayBuf)).toString("base64");
  }

  if (!base64) {
    return NextResponse.json({ error: "Audio diperlukan" }, { status: 400 });
  }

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
    const response: any = await zai.audio.asr.create({
      file_base64: base64,
    });

    const text =
      (response && (response.text || response.transcript)) ||
      (typeof response === "string" ? response : "");

    return NextResponse.json({ success: true, text, mime });
  } catch (err: any) {
    console.error("ASR error:", err);
    return NextResponse.json(
      { error: err?.message || "Transkripsi gagal" },
      { status: 502 }
    );
  }
}
