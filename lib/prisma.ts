import { PrismaClient } from "@prisma/client";

/**
 * Bound the client's own connection pool.
 *
 * Measured against this database: 30 simultaneous queries with Prisma's default
 * pool (num_cpus * 2 + 1, unbounded queueing) dropped 3–10 of them with P1001
 * "can't reach database server" — one class starting an exam together. With
 * connection_limit=5 the same 30 all succeeded in ~3.9s, because the extra work
 * queues in the client instead of opening sockets the server will refuse.
 *
 * Applied here rather than baked into DATABASE_URL so it survives swapping the
 * connection string (e.g. moving to the Supabase pooler), and only when the URL
 * doesn't already say otherwise.
 */
const POOL_DEFAULTS: Record<string, string> = {
  connection_limit: "5",
  pool_timeout: "30", // seconds a query waits for a free connection
};

/**
 * Append the pool params textually.
 *
 * Deliberately NOT `new URL(...).toString()`: that re-serialises the authority,
 * and a password containing a literal `@` or `%` comes back percent-encoded —
 * a different credential than the one the operator set, which fails to connect
 * in a way that looks like the database being down. Appending to the query
 * string leaves the credential byte-for-byte intact.
 */
function pooledUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  const [base, query = ""] = raw.split(/\?(.*)/s);
  const params = new URLSearchParams(query);
  for (const [k, v] of Object.entries(POOL_DEFAULTS)) {
    if (!params.has(k)) params.set(k, v);
  }
  return `${base}?${params.toString()}`;
}

// Reuse a single client across hot-reloads in dev to avoid exhausting
// connections. In production each serverless instance imports the module once,
// so the module-level const is already the singleton.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: pooledUrl() } },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
