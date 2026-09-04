import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/auth";
import { OfflineBanner } from "@/components/OfflineBanner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MANABI — Learning Management System",
  description:
    "A professional, role-based JLPT mock-exam portal: admin templates, teacher question banks, a proctored exam room, and instant section-by-section results.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jetbrains.variable} antialiased`}>
        <div
          hidden
          dangerouslySetInnerHTML={{
            __html: `<!--
  DIRECTION CONTRACT — MANABI JLPT Portal  (seed: professional-canon, Modern EdTech)
  THESIS: A trustworthy, modern exam portal that gets out of the way of the task —
    clarity, hierarchy, and instant feedback over decoration.
  OWN-WORLD: Slate-50 canvas, white cards with soft shadows. Indigo #4F46E5 primary,
    emerald success, rose fail, amber highlight. Inter throughout, JetBrains Mono for
    timers & scores. Colour-coded JLPT levels; clean rounded chips and a filled
    question-navigator grid replace the old manuscript motifs.
  STORY: Admin defines exam skeletons (levels, sections, timing, thresholds);
    teacher fills open slots with tagged questions and publishes directly; student
    sits one timed section at a time under proctoring and receives an immediate
    section-by-section pass/fail verdict.
  FIRST VIEWPORT: Sign-in with an indigo gradient hero and three role cards.
  FORM: Modern EdTech / SaaS dashboard — user-chosen professional canon.
  FINISH: unreviewed and undocumented is unfinished; this build ends with the
    finish review, the verdict, and DESIGN.md.
-->`,
          }}
        />
        <OfflineBanner />
        <SessionProvider session={session} refetchOnWindowFocus={false}>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
