import type { ProviderConfig } from "./types";
import { circuitState, deadlineSignal, NEXUS_TIMEOUTS, recordCircuitFailure, recordCircuitSuccess } from "./resilience";

function getConfig(): ProviderConfig | null {
  const apiKey = process.env.NEXUS_API_KEY || process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const provider = process.env.NEXUS_PROVIDER || (process.env.OPENROUTER_API_KEY ? "openrouter" : "openai-compatible");
  const endpoint = process.env.NEXUS_API_BASE_URL || "https://openrouter.ai/api/v1/chat/completions";
  const model = process.env.NEXUS_MODEL || "openrouter/free";
  const fallbackModel = process.env.NEXUS_FALLBACK_MODEL || undefined;
  let parsed: URL;
  try { parsed = new URL(endpoint); } catch { throw new Error("NEXUS_API_BASE_URL harus berupa URL yang valid."); }
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !(localHost && process.env.NEXUS_ALLOW_INSECURE_LOCAL === "true")) throw new Error("Provider endpoint harus HTTPS; HTTP hanya diizinkan untuk localhost dengan NEXUS_ALLOW_INSECURE_LOCAL=true.");
  if (parsed.username || parsed.password) throw new Error("Jangan menyimpan kredensial di URL provider.");
  return { endpoint: parsed.toString(), apiKey, provider, model, fallbackModel };
}

export function getProviderStatus() {
  try {
    const config = getConfig();
    const primaryCircuit = config ? circuitState(`${config.provider}:${config.model}`) : { open: false, retryAfterMs: 0 };
    return {
      configured: Boolean(config), provider: config?.provider ?? null, model: config?.model ?? null,
      fallbackAvailable: Boolean(config?.fallbackModel), timeoutMs: NEXUS_TIMEOUTS.chat(),
      circuit: primaryCircuit.open ? "open" : "closed", retryAfterMs: primaryCircuit.retryAfterMs,
    };
  } catch {
    return { configured: false, provider: null, model: null, fallbackAvailable: false, timeoutMs: NEXUS_TIMEOUTS.chat(), circuit: "unknown", retryAfterMs: 0 };
  }
}

export async function createChatCompletion(messages: Array<{ role: string; content: string }>, parentSignal?: AbortSignal) {
  const config = getConfig();
  if (!config) throw new Error("Provider belum dikonfigurasi. Atur NEXUS_API_KEY atau OPENROUTER_API_KEY di environment server.");
  const signal = deadlineSignal(NEXUS_TIMEOUTS.chat(), parentSignal);

  const request = async (model: string) => {
    const key = `${config.provider}:${model}`;
    if (circuitState(key).open) throw Object.assign(new Error("Provider sementara dihentikan oleh circuit breaker setelah kegagalan berulang."), { code: "CIRCUIT_OPEN", status: 503 });
    let response: Response;
    try {
      response = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}`,
          ...(config.provider === "openrouter" ? { "HTTP-Referer": process.env.NEXUS_SITE_URL || "http://localhost:3000", "X-Title": "NEXORA NEXUS" } : {}),
        },
        body: JSON.stringify({ model, messages, stream: true }), cache: "no-store", signal,
      });
    } catch (error) {
      if (!parentSignal?.aborted) recordCircuitFailure(key);
      throw error;
    }

    if (response.ok && response.body) {
      recordCircuitSuccess(key);
      return { response, key };
    }
    const status = response.status;
    const retryAfter = Number(response.headers.get("retry-after"));
    await response.body?.cancel().catch(() => undefined);

    // Only retry an explicit 429, once, and only if the delay fits the request deadline.
    if (status === 429 && !signal.aborted) {
      const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 1_000) : 350;
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (!signal.aborted) {
        const retry = await fetch(config.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
          body: JSON.stringify({ model, messages, stream: true }), cache: "no-store", signal,
        });
        if (retry.ok && retry.body) { recordCircuitSuccess(key); return { response: retry, key }; }
        await retry.body?.cancel().catch(() => undefined);
      }
    }

    if (status === 429 || status >= 500) recordCircuitFailure(key);
    throw Object.assign(new Error(`Provider ${config.provider} returned HTTP ${status}.`), { code: "PROVIDER_HTTP_ERROR", status });
  };

  let result: Awaited<ReturnType<typeof request>>;
  let usedFallback = false;
  try {
    result = await request(config.model);
  } catch (primaryError) {
    if (!config.fallbackModel || config.fallbackModel === config.model || signal.aborted) throw primaryError;
    result = await request(config.fallbackModel);
    usedFallback = true;
  }
  return { ...result, config, model: usedFallback ? config.fallbackModel! : config.model, usedFallback, signal };
}
