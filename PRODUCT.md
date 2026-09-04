# MANABI — JLPT Examination Portal

## What it is
A role-based online examination platform for JLPT (Japanese Language Proficiency
Test) mock exams, with Admin / Teacher / Student roles and basic browser-based
proctoring. This repository is the **design-complete frontend prototype**: every
screen is built and interactive, driven by in-memory mock data. There is no real
database, auth, or server-side scoring yet.

## Roles
- **Admin** — creates per-level exam *templates* (sections, per-section timing,
  question counts, pass/fail thresholds); manages teacher and student accounts;
  reads institute-wide results and analytics.
- **Teacher** — authors questions tagged by level (N5–N1) and section; slots them
  into an existing template to build a live exam; **publishes directly, with no
  admin approval**; reads results only for exams they published.
- **Student** — sees assigned/published exams; sits them under proctoring rules;
  gets immediate results (pass/fail per section + overall) on submit.

## Product truths that shape the design
- **Sectional pass rule.** JLPT is scored per-section *and* overall — a student
  can fail even with a high total if any one section is below its threshold. The
  portal enforces and surfaces this everywhere results appear.
- **Templates are fixed skeletons.** Admin owns sections/timing/thresholds once
  per level; teachers only fill open question slots and never touch structure.
- **Listening via TTS.** Teachers write a Japanese *script*; the student player
  reads it aloud with the browser Web Speech API. Respect `play_limit` per
  question. Browser JP voice quality varies — flagged in the editor and player;
  a text transcript fallback is always available.
- **Proctoring is a soft flag, not an auto-fail.** Tab-switch and fullscreen-exit
  counts are recorded on the attempt and shown to teacher/admin. It must be
  disclosed to the student before the exam starts.

## Scope (this prototype)
In: all three role dashboards and flows, template builder, question bank with TTS
preview, exam builder, the exam room (per-section timer, genkōyōshi progress grid,
proctoring events, TTS + transcript), immediate stamped results.
Out (per spec §9): payments, real audio upload, teacher-question approval workflow,
advanced AI proctoring, and any real backend (DB / auth / persistence).

## Audience & scene
Language-school students sitting timed mock exams at a desk under normal light;
teachers and admins reviewing on laptops. Light, paper-like surface throughout.

## Tech
Next.js (App Router) + TypeScript, Tailwind CSS v4, self-hosted Google fonts via
next/font. Mock data in `lib/mock.ts`. Client state only; nothing persists.
