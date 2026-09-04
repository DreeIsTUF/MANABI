# MANABI — deployment checklist

This archive contains **no secrets**. `.env` was deliberately excluded; every
value below has to be set in your host's environment (Vercel → Project →
Settings → Environment Variables).

## 1. Install and generate

```bash
npm ci
npx prisma generate
```

## 2. Environment variables

Copy the names from `.env.example`. All of these are required in production:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | **Pooled** connection (Supabase port **6543**, `?pgbouncer=true`). Not the direct 5432 endpoint — see §4. |
| `DIRECT_URL` | Direct 5432 connection. Migrations only; the pooler can't run DDL. |
| `AUTH_SECRET` | `openssl rand -base64 32`. A new value invalidates all sessions. |
| `AUTH_TRUST_HOST` | `true` behind Vercel/any proxy. |
| `UPSTASH_REDIS_REST_URL` | From the Upstash database's **REST API** panel. |
| `UPSTASH_REDIS_REST_TOKEN` | Same panel. Needs write access. |

If a password in a connection string contains `@ : / ? # %`, percent-encode it
(`@` → `%40`). An un-encoded `@` parses differently in different clients and
fails in ways that look like the database being down.

Do **not** set `ALLOW_DESTRUCTIVE_SEED`. See §5.

## 3. Migrate and create the first admin

```bash
npx prisma migrate deploy

ADMIN_EMAIL=you@school.jp ADMIN_NAME="Your Name" ADMIN_PASSWORD='…' \
  npm run db:provision
```

`db:provision` creates or re-passwords exactly one account (min 12 chars, bcrypt
cost 12). Every other account is created from **/admin/users**, which requires a
per-account password — there is no shared default.

## 4. Verify before letting students in

```bash
npm run verify:ratelimit   # exit 0 = Upstash live; exit 2 = still in-memory
npm run test               # 36 unit tests
npm run build
```

`verify:ratelimit` exiting **2** means `UPSTASH_*` didn't reach the runtime and
the limiter fell back to a per-instance Map — it will not actually cap anything
across serverless instances. Treat 2 as a failed deploy.

Connection pooling: measured on a free Supabase instance (`max_connections=60`),
30 simultaneous queries on the **direct** endpoint dropped 3–10 with `P1001`.
With the pooler plus the client-side `connection_limit=5` set in `lib/prisma.ts`,
all 30 succeeded. One class starting an exam together is ~30 concurrent requests.

## 4b. Keep the database awake (`/api/health`)

Supabase's free tier pauses a project after ~7 days idle, and a small institute
can easily go that long between exams — so the first person back gets a cold
start or a connection error. `GET /api/health` runs a real `SELECT 1`, which is
what actually prevents the pause; a route that just returned 200 would keep the
app warm while the database slept underneath it.

```
$ curl https://YOUR-APP/api/health
{"status":"ok","db":"ok","ms":483}      # HTTP 200
{"status":"degraded","db":"down","ms":39} # HTTP 503 when the DB is unreachable
```

Point a free uptime monitor (UptimeRobot, Better Stack, cron-job.org) at it every
few days — hourly is plenty and costs nothing. The non-200 doubles as an alert.

It is public and unauthenticated on purpose, so it deliberately reports almost
nothing: no versions, row counts, env values or rate-limiter internals.

To confirm the deployed instance really got `UPSTASH_*` — `verify:ratelimit` only
proves your *local* shell can reach Redis — try six wrong passwords against the
live login. The sixth should say "Too many attempts". If it never does, the
limiter fell back to the in-memory Map.

## 5. Demo data — keep it locked

`npm run db:seed` **deletes every row** (users, exams, attempts) before inserting
demo data. It refuses to run unless `ALLOW_DESTRUCTIVE_SEED=true` and refuses
under `NODE_ENV=production`. Never set that variable on the institute database.

Any demo accounts still present from testing should be deactivated from
/admin/users before go-live — deactivated accounts cannot sign in.

## 6. Fonts

`public/fonts/` is empty. `MANABI` (Peace Sans) and the tagline (Helvetica World)
currently fall back to Arial Black / Helvetica and log 404s on every page load.
Drop the licensed files in with these exact names — no code change needed:

```
public/fonts/PeaceSans.woff2        public/fonts/HelveticaWorld.woff2
public/fonts/PeaceSans.woff         public/fonts/HelveticaWorld.woff
```

## 7. Known limitations

- **Supabase free tier auto-pauses** after ~7 days idle. The first request to a
  cold project is slow or errors. Not acceptable on exam morning — keep it warm
  or move to a paid instance.
- The rate limiter **fails open** if Redis is unreachable, so an Upstash outage
  can't lock a class out of an exam. Availability was chosen over brute-force
  protection during an incident.
- Two npm advisories are accepted: `postcss` vendored inside Next (needs a
  `next@16` major; our own Tailwind pipeline uses a patched 8.5.26) and
  `deepmerge-ts` under the Prisma CLI (Prisma 7 still pins the same version).
  Both are build/CLI-time only and process no untrusted input.
- Proctoring (fullscreen lock, tab-switch detection) is unreliable on mobile
  browsers, which is why only the login and practice flows are responsive; the
  proctored exam is desktop/laptop only by design.
