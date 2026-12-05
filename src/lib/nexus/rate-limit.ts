type Bucket = { count: number; resetAt: number };

const globalForRateLimit = globalThis as typeof globalThis & { __nexusRateLimit?: Map<string, Bucket> };
const buckets = globalForRateLimit.__nexusRateLimit ??= new Map<string, Bucket>();

/** Best-effort per-process guard. Use an edge/WAF or shared store for multi-instance deployments. */
export function checkRateLimit(key: string, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5_000) {
      for (const [entry, value] of buckets) if (value.resetAt <= now) buckets.delete(entry);
    }
    return { allowed: true, retryAfter: 0 };
  }
  if (bucket.count >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  bucket.count += 1;
  return { allowed: true, retryAfter: 0 };
}
