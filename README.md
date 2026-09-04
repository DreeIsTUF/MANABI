# MANABI — JLPT Examination Portal (frontend prototype)

A role-based JLPT mock-exam portal (Admin / Teacher / Student) with a
genkōyōshi-manuscript-paper design world. This is the **design-complete
frontend**: every screen is built and interactive, driven by in-memory mock data
(`lib/mock.ts`). No database, auth, or persistence yet — see `PRODUCT.md` §Scope.

## Run

```bash
npm install
npm run dev      # http://localhost:3000  (or the port you pass with --port)
```

```bash
npm run build && npm start   # production build
```

## Where things live
- `app/` — App Router routes (see the map in `DESIGN.md` §Structure).
- `components/` — shared UI (Brand, Badges, AppShell, Ledger, ScoreBar, SpeakButton).
- `lib/mock.ts` — all seed data (people, templates, questions, exams, attempts).
- `app/globals.css` — the design system: palette, fonts, and the genkōyōshi motifs.
- `DESIGN.md` — the shipped design system. `PRODUCT.md` — product truth & scope.

## Demo tour
Sign-in offers three role doors. Notable flow: **Student → Available exams →
Start → Enter & begin**. Each section shows an intro, then the exam room with a
per-section countdown, the genkōyōshi progress grid (squares ink-fill as you
answer), TTS listening with a transcript fallback, and live proctoring (tab-switch
/ fullscreen-exit counters). Submit lands on an immediate stamped verdict.

## Not yet real (prototype limits)
Auth is a demo role switch (no passwords). Scoring/persistence are client-side and
reset on reload. Listening audio uses the browser Web Speech API — Japanese voice
quality varies by OS/browser; swap for a cloud TTS voice before a graded sitting.
