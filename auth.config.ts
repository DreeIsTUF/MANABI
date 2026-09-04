import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/types";

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

/**
 * Edge-safe config shared by middleware and the Node auth instance.
 * No Prisma / bcrypt here — the Credentials provider lives in auth.ts.
 */
export const authConfig = {
  trustHost: true,
  pages: { signIn: "/login" },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
    updateAge: 60 * 60, // refresh once per hour of activity
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
    // Role-based route protection (runs in middleware).
    authorized({ auth, request }) {
      const { nextUrl } = request;
      const path = nextUrl.pathname;
      const user = auth?.user;
      const role = user?.role;

      // Signed-in users shouldn't sit on the login page.
      if (path === "/login") {
        if (user) {
          return Response.redirect(new URL(role ? ROLE_HOME[role] : "/", nextUrl));
        }
        return true;
      }

      // Any authenticated user may sit an exam.
      if (path.startsWith("/exam")) return !!user;

      const needs: Role | null = path.startsWith("/admin")
        ? "admin"
        : path.startsWith("/teacher")
          ? "teacher"
          : path.startsWith("/student")
            ? "student"
            : null;

      if (needs) {
        if (!user) return false; // → redirect to /login
        if (role !== needs) {
          return Response.redirect(new URL(role ? ROLE_HOME[role] : "/", nextUrl));
        }
        return true;
      }

      return true;
    },
  },
  providers: [], // Credentials provider is added in auth.ts (Node runtime)
} satisfies NextAuthConfig;
