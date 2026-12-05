import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/nexus/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const provider = getProviderStatus();
  const checks = {
    chatProvider: provider,
    liveSearchProvider: Boolean(process.env.ZAI_API_KEY),
    crossrefApi: true,
    openalexApi: true,
    visionProvider: Boolean(process.env.NEXUS_VISION_API_URL && process.env.NEXUS_VISION_API_KEY && process.env.NEXUS_VISION_MODEL),
    imageProvider: Boolean(process.env.NEXUS_IMAGE_API_URL && process.env.NEXUS_IMAGE_API_KEY && process.env.NEXUS_IMAGE_MODEL),
    persistentDatabase: Boolean(process.env.DATABASE_URL),
    memoryApi: true,
  };
  const configuredCount = Object.values(checks).filter((value) => typeof value === "boolean" ? value : value.configured).length;
  const total = Object.keys(checks).length;
  return NextResponse.json({
    success: true,
    mode: "configuration-and-connectivity-declaration",
    checks,
    summary: { configuredCount, total, ranActualProviders: false },
    note: "A successful configuration check is not proof of generation, retrieval, or model availability. Run provider calls for actual validation.",
  }, { headers: { "Cache-Control": "no-store" } });
}
