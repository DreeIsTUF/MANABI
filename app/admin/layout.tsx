"use client";

import { LayoutGrid, FileStack, Users, BarChart3, LineChart } from "lucide-react";
import { AppShell, type NavItem } from "@/components/AppShell";

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/analytics", label: "Analytics", icon: LineChart },
  { href: "/admin/templates", label: "Templates", icon: FileStack },
  { href: "/admin/users", label: "People", icon: Users },
  { href: "/admin/results", label: "Institute results", icon: BarChart3 },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell role="admin" nav={NAV}>
      {children}
    </AppShell>
  );
}
