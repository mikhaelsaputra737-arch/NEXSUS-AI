import { NextRequest, NextResponse } from "next/server";
import { NEXUS_TIMEOUTS, deadlineSignal, tryAcquire } from "@/lib/nexus/resilience";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_IMAGES = 4; const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
function isAllowedDataUrl(value: string) { return /^data:image\/((jpeg)|(png)|(webp)|(gif));base64,[A-Za-z0-9+/=]+$/.test(value); }
function estimateBase64Bytes(value: string) { const comma = value.indexOf(","); if (comma < 0) return 0; return Math.floor((value.length - comma - 1) * 3 / 4); }

export async function POST(req: NextRequest) {
  const started = Date.now(); const release = tryAcquire("vision", 4);
  if (!release) return NextResponse.json({ error: "Vision provider sedang sibuk; coba lagi sebentar." }, { status: 503, headers: { "Retry-After": "3" } });
  try {
    let body: { prompt?: string; images?: string[]; history?: Array<{ role: "user" | "assistant"; content: string }> };
    try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }
    const prompt = (body.prompt || "").trim().slice(0, 8_000); const rawImages = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
    if (!prompt && !rawImages.length) return NextResponse.json({ error: "Prompt atau gambar diperlukan" }, { status: 400 });
    if (!rawImages.length) return NextResponse.json({ error: "Minimal satu gambar diperlukan untuk mode vision" }, { status: 400 });
    for (const image of rawImages) {
      if (!isAllowedDataUrl(image)) return NextResponse.json({ error: "Format gambar tidak didukung atau URL eksternal tidak diizinkan" }, { status: 400 });
      if (estimateBase64Bytes(image) > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Ukuran gambar melebihi 8 MB" }, { status: 413 });
    }
    const providerUrl = process.env.NEXUS_VISION_API_URL; const providerKey = process.env.NEXUS_VISION_API_KEY; const providerModel = process.env.NEXUS_VISION_MODEL;
    if (!providerUrl || !providerKey || !providerModel) return NextResponse.json({ success: false, code: "VISION_PROVIDER_NOT_CONFIGURED", error: "Provider vision belum dikonfigurasi di server." }, { status: 503 });
    let url: URL;
    try { url = new URL(providerUrl); } catch { return NextResponse.json({ error: "NEXUS_VISION_API_URL tidak valid." }, { status: 500 }); }
    if (url.protocol !== "https:" && !(url.hostname === "localhost" && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) return NextResponse.json({ error: "NEXUS_VISION_API_URL harus HTTPS" }, { status: 500 });
    const history = Array.isArray(body.history) ? body.history.slice(-10).map((m) => ({ role: m.role, content: String(m.content).slice(0, 8_000) })) : [];
    const system = "Anda adalah Vision Agent NEXSUS AI. Analisis OCR, objek, konteks visual, diagram, grafik, tabel, dan dokumen. Bedakan observasi dari interpretasi. Nyatakan ketidakpastian; jangan mengarang teks atau nilai.";
    const content: any[] = [{ type: "text", text: prompt || "Analisis gambar termasuk OCR, objek, diagram, grafik, tabel, dan konteks." }, ...rawImages.map((image) => ({ type: "image_url", image_url: { url: image } }))];
    const signal = deadlineSignal(NEXUS_TIMEOUTS.vision(), req.signal);
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${providerKey}` }, body: JSON.stringify({ model: providerModel, messages: [{ role: "system", content: system }, ...history, { role: "user", content }] }), cache: "no-store", signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); console.error(JSON.stringify({ event: "nexus.vision.provider_error", durationMs: Date.now() - started, status: response.status })); return NextResponse.json({ success: false, code: "VISION_PROVIDER_ERROR", error: `Provider vision menolak permintaan (HTTP ${response.status})` }, { status: 502 }); }
      const text = (await response.json())?.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) return NextResponse.json({ success: false, code: "VISION_EMPTY_RESPONSE", error: "Provider vision tidak menghasilkan respons tekstual" }, { status: 502 });
      console.info(JSON.stringify({ event: "nexus.vision.complete", durationMs: Date.now() - started, provider: providerModel }));
      return NextResponse.json({ success: true, text: text.trim(), provider: { model: providerModel, type: "openai-compatible" } }, { headers: { "Cache-Control": "no-store" } });
    } catch (error: any) {
      const timeout = signal.aborted; console.error(JSON.stringify({ event: "nexus.vision.failure", durationMs: Date.now() - started, timeout, error: error?.name || "VISION_ERROR" }));
      return NextResponse.json({ success: false, code: timeout ? "VISION_TIMEOUT" : "VISION_REQUEST_FAILED", error: timeout ? "Vision provider melampaui batas waktu." : "Koneksi ke vision provider gagal." }, { status: timeout ? 504 : 502 });
    }
  } finally { release(); }
}
