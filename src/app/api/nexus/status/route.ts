import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/nexus/provider";
import { NEXUS_MODULES } from "@/lib/nexus/router";

export const dynamic = "force-dynamic";

export async function GET() {
  const provider = getProviderStatus();
  return NextResponse.json({
    name: "NEXORA NEXUS",
    status: "ok",
    provider,
    modules: NEXUS_MODULES.map((module) => ({
      ...module,
      status: module.id === "llm" || module.id === "research" || module.id === "code" || module.id === "writing"
        ? (provider.configured ? "ready" : "needs-provider-config")
        : "provider-integration-required",
    })),
    note: "Status ini melaporkan konfigurasi, bukan pemeriksaan kesehatan provider eksternal.",
  }, { headers: { "Cache-Control": "no-store" } });
}
