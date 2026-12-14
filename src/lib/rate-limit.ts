interface RateEntry {
  timestamps: number[];
}

const store = new Map<string, RateEntry>();

export function checkRateLimit(
  key: string,
  maxRequests = 8,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number; attempts: number } {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    store.set(key, entry);
    return { allowed: false, retryAfterSec, attempts: entry.timestamps.length };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return { allowed: true, retryAfterSec: 0, attempts: entry.timestamps.length };
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

export function peekRateLimit(
  key: string,
  maxRequests = 5,
  windowMs = 15 * 60_000
): { blocked: boolean; retryAfterSec: number; failures: number } {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
  store.set(key, entry);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { blocked: true, retryAfterSec, failures: entry.timestamps.length };
  }
  return { blocked: false, retryAfterSec: 0, failures: entry.timestamps.length };
}

export function recordRateFailure(key: string, windowMs = 15 * 60_000): number {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
  entry.timestamps.push(now);
  store.set(key, entry);
  return entry.timestamps.length;
}

export function getClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") || "127.0.0.1";
}
