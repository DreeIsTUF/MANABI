import { auth } from "@/auth";
import { consume } from "@/lib/rateLimit";

export const runtime = "nodejs";

// Server-side proxy to a Japanese TTS endpoint. The browser can't fetch the
// upstream directly (CORS/referer), but the server can — and it returns the
// MP3 same-origin, so <audio> plays it everywhere, including Brave.
//
// Sign-in required: without it this route is an open relay that any anonymous
// caller can drive, spending our egress and putting our IP behind their
// traffic. It is not reachable through the middleware matcher, so the check
// has to live here.
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return new Response("unauthorized", { status: 401 });

  // Signed in is not the same as unlimited: one account could still drive our
  // egress in a loop. Keyed per user, on the same distributed store as login.
  const rl = await consume("tts", session.user.id);
  if (!rl.ok)
    return new Response("too many requests", {
      status: 429,
      headers: { "Retry-After": String((rl.retryAfterMin ?? 1) * 60) },
    });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").slice(0, 200);
  if (!q) return new Response("missing q", { status: 400 });

  const url =
    "https://translate.google.com/translate_tts?" +
    new URLSearchParams({ ie: "UTF-8", tl: "ja", client: "tw-ob", q }).toString();

  try {
    const upstream = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0", Referer: "https://translate.google.com/" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) return new Response("tts upstream failed", { status: 502 });
    const buf = await upstream.arrayBuffer();
    return new Response(buf, {
      headers: {
        "Content-Type": "audio/mpeg",
        // Per-user audio: keep it out of shared caches.
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return new Response("tts error", { status: 502 });
  }
}
