"use client";

import { BookOpen, ScrollText, Dumbbell } from "lucide-react";
import { AppShell, type NavItem } from "@/components/AppShell";

const NAV: NavItem[] = [
  { href: "/student", label: "Available exams", icon: BookOpen },
  { href: "/student/practice", label: "Practice", icon: Dumbbell },
  { href: "/student/results", label: "My results", icon: ScrollText },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell role="student" nav={NAV}>
      {children}
    </AppShell>
  );
}
