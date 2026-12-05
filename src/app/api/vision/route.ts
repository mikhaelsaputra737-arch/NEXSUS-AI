import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function isAllowedDataUrl(value: string) {
  return /^data:image\/((jpeg)|(png)|(webp)|(gif));base64,[A-Za-z0-9+/=]+$/.test(value);
}

function estimateBase64Bytes(value: string) {
  const comma = value.indexOf(",");
  if (comma < 0) return 0;
  const base64 = value.slice(comma + 1);
  return Math.floor((base64.length * 3) / 4);
}

export async function POST(req: NextRequest) {
  let body: { prompt?: string; images?: string[]; history?: Array<{ role: "user" | "assistant"; content: string }> };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const prompt = (body.prompt || "").trim().slice(0, 8_000);
  const rawImages = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
  if (!prompt && rawImages.length === 0) return NextResponse.json({ error: "Prompt atau gambar diperlukan" }, { status: 400 });
  if (rawImages.length === 0) return NextResponse.json({ error: "Minimal satu gambar diperlukan untuk mode vision" }, { status: 400 });

  const images: string[] = [];
  for (const image of rawImages) {
    if (!isAllowedDataUrl(image)) return NextResponse.json({ error: "Format gambar tidak didukung atau URL eksternal tidak diizinkan" }, { status: 400 });
    if (estimateBase64Bytes(image) > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Ukuran gambar melebihi 8 MB" }, { status: 413 });
    images.push(image);
  }

  const providerUrl = process.env.NEXUS_VISION_API_URL;
  const providerKey = process.env.NEXUS_VISION_API_KEY;
  const providerModel = process.env.NEXUS_VISION_MODEL;
  if (!providerUrl || !providerKey || !providerModel) {
    return NextResponse.json({ success: false, code: "VISION_PROVIDER_NOT_CONFIGURED", error: "Provider vision belum dikonfigurasi. Atur NEXUS_VISION_API_URL, NEXUS_VISION_API_KEY, dan NEXUS_VISION_MODEL di server." }, { status: 503 });
  }

  const url = new URL(providerUrl);
  if (url.protocol !== "https:" && !(url.hostname === "localhost" && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) {
    return NextResponse.json({ error: "NEXUS_VISION_API_URL harus HTTPS" }, { status: 500 });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 8_000) })) : [];
  const systemPrompt = `Anda adalah Vision Agent NEXSUS AI. Analisis gambar secara objektif untuk OCR, objek, konteks visual, diagram, grafik, tabel, dan dokumen. Bedakan hasil visual yang teramati dari interpretasi. Nyatakan ketidakpastian. Jangan mengarang teks, nilai, atau referensi.`;
  const content: any[] = [{ type: "text", text: prompt || "Analisis gambar ini secara mendetail, termasuk teks/OCR yang terlihat, objek, diagram, grafik, tabel, dan konteksnya." }];
  for (const image of images) content.push({ type: "image_url", image_url: { url: image } });

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${providerKey}` },
      body: JSON.stringify({ model: providerModel, messages: [{ role: "system", content: systemPrompt }, ...history, { role: "user", content }], max_tokens: 2000 }),
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return NextResponse.json({ success: false, code: "VISION_PROVIDER_ERROR", error: `Provider vision menolak permintaan (HTTP ${response.status})` }, { status: 502 });
    }
    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) return NextResponse.json({ success: false, code: "VISION_EMPTY_RESPONSE", error: "Provider vision tidak menghasilkan respons tekstual" }, { status: 502 });
    return NextResponse.json({ success: true, text: text.trim(), provider: { model: providerModel, type: "openai-compatible" } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    return NextResponse.json({ success: false, code: "VISION_REQUEST_FAILED", error: "Analisis gambar gagal: koneksi provider atau batas waktu.", detail: error?.name === "TimeoutError" ? "timeout" : undefined }, { status: 504 });
  }
}
