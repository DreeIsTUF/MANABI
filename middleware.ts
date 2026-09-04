import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Edge middleware: reads the JWT and applies the `authorized` role guard.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: [
    "/admin/:path*",
    "/teacher/:path*",
    "/student/:path*",
    "/exam/:path*",
    "/login",
  ],
};
