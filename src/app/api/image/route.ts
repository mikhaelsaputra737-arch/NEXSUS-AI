import { NextRequest, NextResponse } from "next/server";
import { NEXUS_TIMEOUTS, deadlineSignal, tryAcquire } from "@/lib/nexus/resilience";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const VALID_SIZES = new Set(["1024x1024", "768x1344", "864x1152", "1344x768", "1152x864", "1440x720", "720x1440"]);
function isAllowedDataUrl(value: string) { return /^data:image\/((jpeg)|(png)|(webp));base64,[A-Za-z0-9+/=]+$/.test(value); }

export async function POST(req: NextRequest) {
  const started = Date.now();
  const release = tryAcquire("image", 2);
  if (!release) return NextResponse.json({ error: "Provider gambar sedang sibuk; coba lagi sebentar." }, { status: 503, headers: { "Retry-After": "5" } });
  try {
    let body: { prompt?: string; size?: string; mode?: "text-to-image" | "image-to-image" | "edit"; image?: string; mask?: string };
    try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }
    const prompt = (body.prompt || "").trim().slice(0, 4000);
    if (!prompt) return NextResponse.json({ error: "Prompt diperlukan" }, { status: 400 });
    const size = VALID_SIZES.has(body.size || "") ? body.size! : "1024x1024";
    const mode = body.mode === "image-to-image" || body.mode === "edit" ? body.mode : "text-to-image";
    if (mode !== "text-to-image") {
      if (!body.image || !isAllowedDataUrl(body.image)) return NextResponse.json({ error: "Gambar sumber yang valid diperlukan untuk mode ini" }, { status: 400 });
      if (body.mask && !isAllowedDataUrl(body.mask)) return NextResponse.json({ error: "Mask gambar tidak valid" }, { status: 400 });
    }
    const providerUrl = process.env.NEXUS_IMAGE_API_URL; const providerKey = process.env.NEXUS_IMAGE_API_KEY; const providerModel = process.env.NEXUS_IMAGE_MODEL;
    if (!providerUrl || !providerKey || !providerModel) return NextResponse.json({ success: false, code: "IMAGE_PROVIDER_NOT_CONFIGURED", error: "Provider gambar belum dikonfigurasi di server." }, { status: 503 });
    let url: URL;
    try { url = new URL(providerUrl); } catch { return NextResponse.json({ error: "NEXUS_IMAGE_API_URL tidak valid." }, { status: 500 }); }
    if (url.protocol !== "https:" && !(url.hostname === "localhost" && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) return NextResponse.json({ error: "NEXUS_IMAGE_API_URL harus HTTPS" }, { status: 500 });

    const requestBody: Record<string, unknown> = { model: providerModel, prompt, size, n: 1 };
    if (mode !== "text-to-image") { requestBody.image = body.image; if (mode === "edit" && body.mask) requestBody.mask = body.mask; }
    const signal = deadlineSignal(NEXUS_TIMEOUTS.image(), req.signal);
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${providerKey}` }, body: JSON.stringify(requestBody), cache: "no-store", signal });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        console.error(JSON.stringify({ event: "nexus.image.provider_error", durationMs: Date.now() - started, status: response.status }));
        return NextResponse.json({ success: false, code: "IMAGE_PROVIDER_ERROR", error: `Provider gambar menolak permintaan (HTTP ${response.status})` }, { status: response.status === 429 ? 429 : 502, headers: response.status === 429 ? { "Retry-After": response.headers.get("retry-after") || "5" } : undefined });
      }
      const payload = await response.json(); const item = payload?.data?.[0]; const base64 = item?.b64_json; const remoteUrl = item?.url;
      if (!base64 && !remoteUrl) return NextResponse.json({ success: false, code: "IMAGE_EMPTY_RESPONSE", error: "Provider tidak mengembalikan gambar" }, { status: 502 });
      console.info(JSON.stringify({ event: "nexus.image.complete", durationMs: Date.now() - started, mode, provider: providerModel }));
      return NextResponse.json({ success: true, mode, size, base64: base64 || undefined, dataUrl: base64 ? `data:image/png;base64,${base64}` : undefined, url: remoteUrl || undefined, provider: { model: providerModel, type: "openai-compatible" } }, { headers: { "Cache-Control": "no-store" } });
    } catch (error: any) {
      const timeout = signal.aborted; console.error(JSON.stringify({ event: "nexus.image.failure", durationMs: Date.now() - started, timeout, error: error?.name || "IMAGE_ERROR" }));
      return NextResponse.json({ success: false, code: timeout ? "IMAGE_TIMEOUT" : "IMAGE_REQUEST_FAILED", error: timeout ? "Image provider melampaui batas waktu. Sesuaikan NEXUS_IMAGE_TIMEOUT_MS atau gunakan pemrosesan job eksternal." : "Koneksi ke image provider gagal." }, { status: timeout ? 504 : 502 });
    }
  } finally { release(); }
}
