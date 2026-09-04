"use client";

import { LayoutGrid, Library, Layers, BarChart3 } from "lucide-react";
import { AppShell, type NavItem } from "@/components/AppShell";

const NAV: NavItem[] = [
  { href: "/teacher", label: "Overview", icon: LayoutGrid },
  { href: "/teacher/questions", label: "Question bank", icon: Library },
  { href: "/teacher/build", label: "Build exam", icon: Layers },
  { href: "/teacher/results", label: "My results", icon: BarChart3 },
];

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell role="teacher" nav={NAV}>
      {children}
    </AppShell>
  );
}
