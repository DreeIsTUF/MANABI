import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Distributed rate limiting.
 *
 * The store is Upstash Redis, so the counter is shared by every serverless
 * instance — the previous in-memory Map reset per warm lambda, which raised the
 * cost of an attack without ever capping it.
 *
 * If the Upstash env vars are absent the module falls back to the old in-memory
 * behaviour so local dev and CI keep working. That fallback is NOT safe for
 * production; `rateLimitBackend()` reports which one is live so a startup check
 * (or a human) can tell the difference.
 */

const WINDOW = "15 m" as const;
const WINDOW_MS = 15 * 60 * 1000;

// Limits are unchanged from the audit: a targeted brute force against one
// account is the tighter budget; the per-IP budget is what catches spraying
// across many accounts from one host.
export const MAX_PER_EMAIL = 5;
export const MAX_PER_IP = 20;
// Media proxy: generous, since one listening question can fire several plays.
export const MAX_TTS_PER_USER = 60;

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

export function rateLimitBackend(): "upstash" | "memory" {
  return redis ? "upstash" : "memory";
}

/** Sliding window, one limiter per budget — `analytics` off to stay in the
 *  Upstash free tier's command budget.
 *
 *  `ephemeralCache: false` matters: by default the client remembers a blocked
 *  identifier in a local Map until its reset time and short-circuits without
 *  asking Redis. That makes `reset()` a no-op from the caller's point of view —
 *  the Redis keys go, the local memo doesn't — so a user who fumbled their
 *  password and then signed in successfully would stay counted against for the
 *  rest of the window. It also quietly reintroduces per-instance state, which
 *  is the thing we moved to Redis to get rid of. */
function limiter(tokens: number, prefix: string) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(tokens, WINDOW),
    prefix: `manabi:${prefix}`,
    analytics: false,
    ephemeralCache: false,
  });
}

const limiters = {
  email: limiter(MAX_PER_EMAIL, "login-email"),
  ip: limiter(MAX_PER_IP, "login-ip"),
  tts: limiter(MAX_TTS_PER_USER, "tts"),
};
export type Budget = keyof typeof limiters;

// ---- In-memory fallback (dev/CI only) -------------------------------------
type Entry = { count: number; firstAt: number };
const memory = new Map<string, Entry>();
const MAX_KEYS = 10_000;

function memoryCheck(key: string, max: number) {
  const now = Date.now();
  if (memory.size > MAX_KEYS) {
    for (const [k, e] of memory) if (now - e.firstAt > WINDOW_MS) memory.delete(k);
  }
  const e = memory.get(key);
  if (!e || now - e.firstAt > WINDOW_MS) {
    memory.set(key, { count: 1, firstAt: now });
    return { ok: true as const };
  }
  e.count += 1;
  if (e.count > max) {
    return {
      ok: false as const,
      retryAfterMin: Math.max(1, Math.ceil((WINDOW_MS - (now - e.firstAt)) / 60000)),
    };
  }
  return { ok: true as const };
}

export interface RateLimitResult {
  ok: boolean;
  retryAfterMin?: number;
}

/**
 * Consume one token from `budget` for `key`.
 *
 * Fails OPEN if Redis is unreachable: a rate limiter outage must not lock every
 * student out of an exam. The trade-off is deliberate — availability of the
 * institute's exams outranks brute-force protection during an incident — and
 * the failure is logged so it doesn't pass silently.
 */
export async function consume(
  budget: Budget,
  key: string
): Promise<RateLimitResult> {
  const rl = limiters[budget];
  if (!rl) {
    const max =
      budget === "email"
        ? MAX_PER_EMAIL
        : budget === "ip"
          ? MAX_PER_IP
          : MAX_TTS_PER_USER;
    return memoryCheck(`${budget}:${key}`, max);
  }
  try {
    const res = await rl.limit(key);
    if (res.success) return { ok: true };
    const ms = Math.max(0, res.reset - Date.now());
    return { ok: false, retryAfterMin: Math.max(1, Math.ceil(ms / 60000)) };
  } catch (e) {
    console.error("[ratelimit] store unreachable, allowing request", e);
    return { ok: true };
  }
}

/** Clear a key's window — called after a successful sign-in so a user who
 *  fumbled their password isn't still penalised. */
export async function reset(budget: Budget, key: string): Promise<void> {
  if (!redis) {
    memory.delete(`${budget}:${key}`);
    return;
  }
  try {
    // Ratelimit exposes no public reset, so drop its keys directly.
    //
    // Deliberately NOT `redis.keys(pattern)`: KEYS scans the entire keyspace on
    // every call — O(total keys), and on a metered plan it is a command spent
    // per login. The sliding window's key is deterministic,
    // `${prefix}:${identifier}:${floor(now / windowMs)}`, and the algorithm
    // reads the current bucket and the previous one, so deleting exactly those
    // two is both complete and a single DEL.
    const prefix =
      budget === "email" ? "login-email" : budget === "ip" ? "login-ip" : "tts";
    const bucket = Math.floor(Date.now() / WINDOW_MS);
    await redis.del(
      `manabi:${prefix}:${key}:${bucket}`,
      `manabi:${prefix}:${key}:${bucket - 1}`
    );
  } catch (e) {
    console.error("[ratelimit] reset failed", e);
  }
}
