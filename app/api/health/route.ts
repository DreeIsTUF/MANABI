import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
// Never cached or statically rendered — a cached health check reports the past.
export const dynamic = "force-dynamic";

/**
 * Liveness probe. Public and unauthenticated, so an uptime pinger can reach it.
 *
 * Its main job here is keeping the database awake: Supabase's free tier pauses
 * a project after ~7 days idle, and a small institute can easily go that long
 * between exams — so the first person back gets a cold start or an outright
 * connection error. Pointing a free uptime monitor at this every few days is
 * what stops that.
 *
 * The touch has to be a real query. A route that only returns 200 would keep
 * the *app* warm and let the database pause underneath it.
 *
 * Deliberately says almost nothing: status, whether the DB answered, and how
 * long it took. No versions, row counts, env values or limiter internals —
 * anything more is free reconnaissance on a public endpoint.
 */
export async function GET() {
  const started = Date.now();
  let db: "ok" | "down" = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = "ok";
  } catch (e) {
    // Logged server-side where it's safe to be specific.
    console.error("[health] database unreachable", e);
  }
  return Response.json(
    { status: db === "ok" ? "ok" : "degraded", db, ms: Date.now() - started },
    {
      status: db === "ok" ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
