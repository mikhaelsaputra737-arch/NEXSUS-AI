import type { ProviderConfig } from "./types";

function getConfig(): ProviderConfig | null {
  const apiKey = process.env.NEXUS_API_KEY || process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const provider = process.env.NEXUS_PROVIDER || (process.env.OPENROUTER_API_KEY ? "openrouter" : "openai-compatible");
  const endpoint = process.env.NEXUS_API_BASE_URL || "https://openrouter.ai/api/v1/chat/completions";
  const model = process.env.NEXUS_MODEL || "openrouter/free";
  const fallbackModel = process.env.NEXUS_FALLBACK_MODEL || undefined;

  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    throw new Error("NEXUS_API_BASE_URL harus berupa URL yang valid.");
  }
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !(localHost && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) {
    throw new Error("Provider endpoint harus menggunakan HTTPS (HTTP hanya diizinkan untuk localhost dengan NEXUS_ALLOW_INSECURE_LOCAL=true).");
  }
  if (parsed.username || parsed.password) throw new Error("Jangan menyimpan kredensial di URL provider.");

  return { endpoint: parsed.toString(), apiKey, provider, model, fallbackModel };
}

export function getProviderStatus() {
  try {
    const config = getConfig();
    return {
      configured: Boolean(config),
      provider: config?.provider ?? null,
      model: config?.model ?? null,
      fallbackAvailable: Boolean(config?.fallbackModel),
    };
  } catch {
    return { configured: false, provider: null, model: null, fallbackAvailable: false };
  }
}

export async function createChatCompletion(messages: Array<{ role: string; content: string }>) {
  const config = getConfig();
  if (!config) throw new Error("Provider belum dikonfigurasi. Atur NEXUS_API_KEY atau OPENROUTER_API_KEY di environment server.");

  const request = (model: string) => fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
      ...(config.provider === "openrouter" ? {
        "HTTP-Referer": process.env.NEXUS_SITE_URL || "http://localhost:3000",
        "X-Title": "NEXORA NEXUS",
      } : {}),
    },
    body: JSON.stringify({ model, messages, stream: true }),
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });

  let response = await request(config.model);
  let usedFallback = false;
  if (!response.ok && config.fallbackModel && config.fallbackModel !== config.model) {
    await response.body?.cancel().catch(() => undefined);
    response = await request(config.fallbackModel);
    usedFallback = true;
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error("Provider AI tidak tersedia atau menolak permintaan.");
  }
  return { response, config, model: usedFallback ? config.fallbackModel! : config.model, usedFallback };
}
