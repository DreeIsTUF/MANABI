import { describe, it, expect } from "vitest";
import {
  consume,
  reset,
  rateLimitBackend,
  MAX_PER_EMAIL,
  MAX_PER_IP,
} from "../lib/rateLimit";

// No Upstash credentials in CI, so these exercise the in-memory fallback. The
// contract under test is the same either way: N allowed, N+1 refused with a
// retry hint, and reset clearing the window.
describe("login rate limit", () => {
  it("falls back to the in-memory store when Upstash is unconfigured", () => {
    expect(rateLimitBackend()).toBe("memory");
  });

  it(`allows ${MAX_PER_EMAIL} attempts per email then blocks`, async () => {
    const key = "user@example.com-" + Math.random();
    for (let i = 0; i < MAX_PER_EMAIL; i++) {
      expect((await consume("email", key)).ok).toBe(true);
    }
    const blocked = await consume("email", key);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMin).toBeGreaterThan(0);
  });

  it(`allows ${MAX_PER_IP} attempts per IP then blocks`, async () => {
    const key = "203.0.113." + Math.floor(Math.random() * 250);
    for (let i = 0; i < MAX_PER_IP; i++) {
      expect((await consume("ip", key)).ok).toBe(true);
    }
    expect((await consume("ip", key)).ok).toBe(false);
  });

  it("keeps email and IP budgets independent", async () => {
    const shared = "collide-" + Math.random();
    for (let i = 0; i < MAX_PER_EMAIL + 1; i++) await consume("email", shared);
    // The email budget is spent; the IP budget under the same string is not.
    expect((await consume("ip", shared)).ok).toBe(true);
  });

  it("reset clears the counter", async () => {
    const key = "user2@example.com-" + Math.random();
    for (let i = 0; i < MAX_PER_EMAIL; i++) await consume("email", key);
    await reset("email", key);
    expect((await consume("email", key)).ok).toBe(true);
  });

  it("counts concurrent attempts, not just sequential ones", async () => {
    const key = "burst-" + Math.random();
    const results = await Promise.all(
      Array.from({ length: MAX_PER_EMAIL + 5 }, () => consume("email", key))
    );
    const allowed = results.filter((r) => r.ok).length;
    expect(allowed).toBe(MAX_PER_EMAIL);
  });
});
