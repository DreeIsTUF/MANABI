/**
 * Verify the login rate limiter against whatever store is actually configured.
 *
 * Run:  npm run verify:ratelimit
 *
 * Checks, in order:
 *   1. which backend is live — "memory" means UPSTASH_* is missing and the
 *      limit is per-process, i.e. not enforced in production;
 *   2. Redis round-trip;
 *   3. sequential budget — N allowed, N+1 refused;
 *   4. CONCURRENT budget — MAX+10 requests fired at once must let exactly MAX
 *      through. A store that read-modify-writes without atomicity passes (3)
 *      and fails here, which is the case that matters when a class logs in
 *      together;
 *   5. reset clears the window;
 *   6. two keys don't share a budget.
 *
 * Uses throwaway keys, so it is safe to run against production.
 */
import {
  consume,
  reset,
  rateLimitBackend,
  MAX_PER_EMAIL,
} from "../lib/rateLimit";

let failures = 0;
function check(label: string, pass: boolean, detail = "") {
  console.log(`  ${pass ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!pass) failures++;
}

async function main() {
  const backend = rateLimitBackend();
  console.log(`\nRate limiter backend: ${backend.toUpperCase()}`);
  if (backend === "memory") {
    console.log(
      "\n  UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set.\n" +
        "  The limiter is a per-process Map: it resets on restart and is not\n" +
        "  shared between serverless instances, so it does not actually cap\n" +
        "  anything in production. Set both and re-run.\n"
    );
  }

  const tag = `verify-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // 3 — sequential
  const seqKey = `${tag}-seq`;
  let allowed = 0;
  for (let i = 0; i < MAX_PER_EMAIL; i++) {
    if ((await consume("email", seqKey)).ok) allowed++;
  }
  const over = await consume("email", seqKey);
  check(
    `sequential: ${MAX_PER_EMAIL} allowed, next refused`,
    allowed === MAX_PER_EMAIL && !over.ok,
    `allowed=${allowed}, retryAfterMin=${over.retryAfterMin ?? "-"}`
  );

  // 4 — concurrent (the real test)
  const burstKey = `${tag}-burst`;
  const burst = MAX_PER_EMAIL + 10;
  const results = await Promise.all(
    Array.from({ length: burst }, () => consume("email", burstKey))
  );
  const passed = results.filter((r) => r.ok).length;
  check(
    `concurrent: ${burst} at once, exactly ${MAX_PER_EMAIL} allowed`,
    passed === MAX_PER_EMAIL,
    `allowed=${passed}`
  );

  // 5 — reset
  await reset("email", burstKey);
  check("reset clears the window", (await consume("email", burstKey)).ok);

  // 6 — key isolation
  check("a different key has its own budget", (await consume("email", `${tag}-other`)).ok);

  // tidy
  await Promise.all([
    reset("email", seqKey),
    reset("email", burstKey),
    reset("email", `${tag}-other`),
  ]);

  console.log(
    failures === 0
      ? `\nAll checks passed on the ${backend} backend.\n`
      : `\n${failures} check(s) failed.\n`
  );
  process.exit(failures === 0 && backend === "upstash" ? 0 : failures === 0 ? 2 : 1);
}

main().catch((e) => {
  console.error("\nverify-ratelimit crashed:", e);
  process.exit(1);
});
