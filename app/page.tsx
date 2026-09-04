import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ROLE_HOME } from "@/auth.config";

export default async function Home() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  redirect(ROLE_HOME[session.user.role] ?? "/login");
}
