/**
 * In-process sliding-window rate limiter.
 *
 * Works per Node.js instance. For multi-instance production deployments
 * replace the backing store with Redis (e.g. Upstash @upstash/ratelimit)
 * so limits are shared across all instances.
 */

const store = new Map<string, number[]>();

// Prune stale entries every 5 minutes to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of store) {
    const recent = timestamps.filter((t) => now - t < 60_000);
    if (recent.length === 0) store.delete(key);
    else store.set(key, recent);
  }
}, 5 * 60 * 1000).unref?.();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInMs: number;
}

/**
 * @param key       Unique key — typically `"route:ip"` or `"route:userId"`
 * @param limit     Max requests allowed in the window
 * @param windowMs  Window size in milliseconds
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (store.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    return {
      allowed: false,
      remaining: 0,
      resetInMs: windowMs - (now - oldest),
    };
  }

  timestamps.push(now);
  store.set(key, timestamps);

  return {
    allowed: true,
    remaining: limit - timestamps.length,
    resetInMs: windowMs,
  };
}

/** Extract a best-effort client IP from Next.js request headers */
export function getClientIp(req: Request): string {
  const headers = req instanceof Request ? req.headers : (req as { headers: Headers }).headers;
  return (
    headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}

/** Return a 429 response with Retry-After header */
export function rateLimitResponse(resetInMs: number): Response {
  return Response.json(
    { error: "Too many requests. Please wait before trying again." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.ceil(resetInMs / 1000)),
        "X-RateLimit-Limit": "0",
      },
    }
  );
}
