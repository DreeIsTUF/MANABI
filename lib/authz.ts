import { auth } from "@/auth";
import type { Role } from "./types";

export class AuthzError extends Error {}

/** Returns the authenticated session user or throws. */
export async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new AuthzError("You must be signed in.");
  return session.user;
}

/** Returns the authenticated user if their role is allowed, else throws. */
export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new AuthzError("You don't have permission to do that.");
  }
  return user;
}
