"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { consume, reset } from "@/lib/rateLimit";
import type { Role } from "@/lib/types";

export type LoginState = { error?: string };

// One message for every failure mode — wrong password, unknown email, wrong
// role, deactivated account. Naming which one it was would let an anonymous
// caller enumerate who has an account here and what role they hold.
const GENERIC_FAILURE = "Incorrect email, password, or role.";

async function clientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return (
    fwd?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown"
  );
}

export async function signInAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "") as Role | "";

  if (!role) return { error: "Select your role to continue." };
  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  // Per-IP first: catches spraying across many emails, which the per-email
  // counter below is blind to by construction.
  const ip = await clientIp();
  const rlIp = await consume("ip", ip);
  if (!rlIp.ok) {
    return {
      error: `Too many attempts from this network. Try again in about ${rlIp.retryAfterMin} minute${
        rlIp.retryAfterMin === 1 ? "" : "s"
      }.`,
    };
  }
  const rl = await consume("email", email);
  if (!rl.ok) {
    return {
      error: `Too many attempts. Try again in about ${rl.retryAfterMin} minute${
        rl.retryAfterMin === 1 ? "" : "s"
      }.`,
    };
  }

  // Role gate. The lookup stays server-side and the failure is indistinguishable
  // from a bad password, so it can't be used to probe for accounts.
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { role: true, active: true },
  });
  if (existing && existing.active && existing.role !== role) {
    return { error: GENERIC_FAILURE };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: GENERIC_FAILURE };
    }
    throw e;
  }

  await reset("email", email);
  await reset("ip", ip);
  // "/" resolves the signed-in user to their role dashboard.
  redirect("/");
}
