/**
 * Create (or re-password) ONE real account — the first admin, or a rescue when
 * someone is locked out. Everything else should be created through the admin UI
 * at /admin/users, which sets a per-account password.
 *
 * There is deliberately no default password: this script previously gave three
 * accounts a shared, committed, publicly-known one.
 *
 * Run:
 *   ADMIN_EMAIL=you@school.jp ADMIN_NAME="Your Name" ADMIN_PASSWORD='…' \
 *     npm run db:provision
 *
 * Idempotent: upserts by email, so re-running only resets that account's
 * password. Prefer passing the password via an env var read from your shell
 * history-ignored store rather than typing it inline.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const MIN_PASSWORD = 12;

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`\n  Missing ${name}.\n\n  Usage:\n    ADMIN_EMAIL=you@school.jp ADMIN_NAME="Your Name" ADMIN_PASSWORD='…' npm run db:provision\n`);
    process.exit(1);
  }
  return v;
}

async function main() {
  const email = required("ADMIN_EMAIL").toLowerCase();
  const name = required("ADMIN_NAME");
  const password = required("ADMIN_PASSWORD");
  const role = (process.env.ADMIN_ROLE ?? "admin") as
    | "admin"
    | "teacher"
    | "student";

  if (password.length < MIN_PASSWORD) {
    console.error(
      `\n  ADMIN_PASSWORD must be at least ${MIN_PASSWORD} characters.\n` +
        `  This is the account that can create every other account — give it a\n` +
        `  long, unique password from a password manager.\n`
    );
    process.exit(1);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error("\n  ADMIN_EMAIL is not a valid address.\n");
    process.exit(1);
  }
  if (!["admin", "teacher", "student"].includes(role)) {
    console.error("\n  ADMIN_ROLE must be admin, teacher or student.\n");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const r = await prisma.user.upsert({
    where: { email },
    update: { name, role, active: true, passwordHash },
    create: { email, name, role, active: true, passwordHash },
  });
  console.log(`  · ${r.role.padEnd(7)} ${r.email}  (${r.name})`);
  console.log("Done. The password was not printed — it is the one you supplied.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
