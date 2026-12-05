import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_SIZES = new Set(["1024x1024", "768x1344", "864x1152", "1344x768", "1152x864", "1440x720", "720x1440"]);

function isAllowedDataUrl(value: string) {
  return /^data:image\/((jpeg)|(png)|(webp));base64,[A-Za-z0-9+/=]+$/.test(value);
}

export async function POST(req: NextRequest) {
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

  const providerUrl = process.env.NEXUS_IMAGE_API_URL;
  const providerKey = process.env.NEXUS_IMAGE_API_KEY;
  const providerModel = process.env.NEXUS_IMAGE_MODEL;
  if (!providerUrl || !providerKey || !providerModel) {
    return NextResponse.json({ success: false, code: "IMAGE_PROVIDER_NOT_CONFIGURED", error: "Provider gambar belum dikonfigurasi. Atur NEXUS_IMAGE_API_URL, NEXUS_IMAGE_API_KEY, dan NEXUS_IMAGE_MODEL di server." }, { status: 503 });
  }

  const url = new URL(providerUrl);
  if (url.protocol !== "https:" && !(url.hostname === "localhost" && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) return NextResponse.json({ error: "NEXUS_IMAGE_API_URL harus HTTPS" }, { status: 500 });

  const requestBody: Record<string, unknown> = { model: providerModel, prompt, size, n: 1 };
  if (mode !== "text-to-image") {
    requestBody.image = body.image;
    if (mode === "edit" && body.mask) requestBody.mask = body.mask;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${providerKey}` },
      body: JSON.stringify(requestBody),
      cache: "no-store",
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return NextResponse.json({ success: false, code: "IMAGE_PROVIDER_ERROR", error: `Provider gambar menolak permintaan (HTTP ${response.status})` }, { status: 502 });
    }

    const payload = await response.json();
    const item = payload?.data?.[0];
    const base64 = item?.b64_json;
    const remoteUrl = item?.url;
    if (!base64 && !remoteUrl) return NextResponse.json({ success: false, code: "IMAGE_EMPTY_RESPONSE", error: "Provider tidak mengembalikan gambar" }, { status: 502 });

    return NextResponse.json({
      success: true,
      mode,
      size,
      base64: base64 || undefined,
      dataUrl: base64 ? `data:image/png;base64,${base64}` : undefined,
      url: remoteUrl || undefined,
      provider: { model: providerModel, type: "openai-compatible" },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    return NextResponse.json({ success: false, code: "IMAGE_REQUEST_FAILED", error: "Generasi gambar gagal: koneksi provider atau batas waktu.", detail: error?.name === "TimeoutError" ? "timeout" : undefined }, { status: 504 });
  }
}
