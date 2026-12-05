type Circuit = { failures: number; openUntil: number };
const globalState = globalThis as typeof globalThis & {
  __nexusCircuits?: Map<string, Circuit>;
  __nexusActiveRequests?: Map<string, number>;
};
const circuits = globalState.__nexusCircuits ??= new Map();
const activeRequests = globalState.__nexusActiveRequests ??= new Map();

function boundedMs(envName: string, fallback: number, min = 1_000, max = 120_000) {
  const parsed = Number(process.env[envName]);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, Math.floor(parsed))) : fallback;
}

export const NEXUS_TIMEOUTS = {
  chat: () => boundedMs("NEXUS_CHAT_TIMEOUT_MS", 45_000),
  research: () => boundedMs("NEXUS_RESEARCH_TIMEOUT_MS", 8_000, 500, 30_000),
  vision: () => boundedMs("NEXUS_VISION_TIMEOUT_MS", 45_000),
  image: () => boundedMs("NEXUS_IMAGE_TIMEOUT_MS", 45_000),
};

export function deadlineSignal(timeoutMs: number, parent?: AbortSignal) {
  const timeout = AbortSignal.timeout(timeoutMs);
  return parent ? AbortSignal.any([parent, timeout]) : timeout;
}

/** A bounded in-process concurrency gate; use a shared queue for multi-instance deployments. */
export function tryAcquire(key: string, limit: number) {
  const active = activeRequests.get(key) || 0;
  if (active >= limit) return null;
  activeRequests.set(key, active + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const next = (activeRequests.get(key) || 1) - 1;
    if (next <= 0) activeRequests.delete(key);
    else activeRequests.set(key, next);
  };
}

export function circuitState(key: string) {
  const circuit = circuits.get(key);
  if (!circuit || circuit.openUntil <= Date.now()) {
    if (circuit) circuits.delete(key);
    return { open: false, retryAfterMs: 0 };
  }
  return { open: true, retryAfterMs: circuit.openUntil - Date.now() };
}

export function recordCircuitSuccess(key: string) {
  circuits.delete(key);
}

export function recordCircuitFailure(key: string) {
  const circuit = circuits.get(key) || { failures: 0, openUntil: 0 };
  circuit.failures += 1;
  if (circuit.failures >= 3) circuit.openUntil = Date.now() + boundedMs("NEXUS_CIRCUIT_OPEN_MS", 30_000, 5_000, 180_000);
  circuits.set(key, circuit);
  return circuit;
}
