import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { SYSTEM_PROMPT } from "@/lib/ai-persona";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HistoryItem = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  let body: {
    prompt?: string;
    images?: string[]; // data URLs (data:image/...;base64,...) or http(s) URLs
    history?: HistoryItem[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body.prompt || "").trim();
  const images = Array.isArray(body.images) ? body.images.filter(Boolean) : [];

  if (!prompt && images.length === 0) {
    return NextResponse.json(
      { error: "Prompt atau gambar diperlukan" },
      { status: 400 }
    );
  }

  if (images.length === 0) {
    return NextResponse.json(
      { error: "Minimal satu gambar diperlukan untuk mode vision" },
      { status: 400 }
    );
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

  // Build multimodal messages: system prompt + history (text) + final user
  // message carrying the prompt and all images.
  const messages: any[] = [
    {
      role: "assistant",
      content: `${SYSTEM_PROMPT}\n\nKapan pun pengguna mengirim gambar, gunakan kemampuan visionmu untuk menganalisis gambar tersebut secara akurat dan objektif.`,
    },
  ];

  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
  for (const m of history) {
    messages.push({ role: m.role, content: m.content });
  }

  const userContent: any[] = [];
  if (prompt) userContent.push({ type: "text", text: prompt });
  for (const img of images) {
    userContent.push({ type: "image_url", image_url: { url: img } });
  }
  messages.push({ role: "user", content: userContent });

  try {
    const response = await zai.chat.completions.createVision({
      model: "glm-4.6v",
      messages,
      thinking: { type: "disabled" },
    } as any);

    const text =
      (response as any)?.choices?.[0]?.message?.content ??
      "Tidak ada respons dari model vision.";

    return NextResponse.json({ success: true, text });
  } catch (err: any) {
    console.error("Vision error:", err);
    return NextResponse.json(
      { error: err?.message || "Analisis gambar gagal" },
      { status: 502 }
    );
  }
}
