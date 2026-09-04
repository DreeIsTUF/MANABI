# MANABI — Design System

Derived from the shipped build. **Modern EdTech / SaaS** direction: a trustworthy,
contemporary exam portal that gets out of the way of the task. Clarity, hierarchy,
and instant feedback over decoration. (This replaces an earlier genkōyōshi
manuscript-paper concept; product function and content are unchanged.)

Mode: **Operate** — dashboards, editors, and a focused exam room. Expression lives
in precise details (color-coded levels, mono numerals, soft-shadowed cards).

## Palette
CSS custom properties in `app/globals.css` under `@theme`. Token *names* are kept
stable across the codebase; the values below define the look.

| Token | Value | Role |
|---|---|---|
| `--color-canvas` | `#F8FAFC` | App background (slate-50) |
| `--color-washi` | `#FFFFFF` | Card / input surface |
| `--color-washi-deep` | `#F1F5F9` | Subtle stripe / hover (slate-100) |
| `--color-indigo` | `#4F46E5` | Primary — actions, active nav, links |
| `--color-indigo-ink` | `#4338CA` | Hover / pressed |
| `--color-indigo-haze` | `#6366F1` | Muted accent / gradient stop |
| `--color-indigo-wash` | `#EEF2FF` | Tinted fills (active nav, chips) |
| `--color-sumi` | `#0F172A` | Headings / body (slate-900) |
| `--color-sumi-soft` | `#475569` | Secondary text (slate-600) |
| `--color-sumi-faint` | `#94A3B8` | Tertiary / captions (slate-400) |
| `--color-matcha` | `#10B981` | Pass / success (emerald) |
| `--color-hanko` | `#E11D48` | Fail / danger / final countdown (rose) |
| `--color-kinari` | `#D97706` | Highlight / flagged / N1 (amber) |
| `--color-line` / `-strong` | `#E5E7EB` / `#D1D5DB` | Hairlines / input borders |

Color strategy: **Restrained** — neutral slate canvas + white cards, indigo as the
single carrying accent; emerald/rose/amber reserved for semantic states. Light only;
the use scene is a lit desk / laptop.

Levels are colour-banded: N5–N4 emerald, N3–N2 indigo, N1 amber.

## Typography
Self-hosted via `next/font/google`.
- **UI / display** — Inter (`--font-inter`), used for body and headings; headings
  are heavier weight with tight tracking (`-0.02em`).
- **Data / timers / scores** — JetBrains Mono (`--font-jetbrains`), `tabular-nums`.

## Components (`components/`)
- `Brand` / `BrandMark` — indigo-gradient rounded tile with the 語 glyph + wordmark;
  `invert` renders a translucent white tile for the gradient hero.
- `Badges` — `LevelBadge` (colour-banded rounded chip, mono), `HankoStamp` (solid
  emerald/rose circle with a check/✕ icon, or a short label), `StatusPill`.
- `AppShell` — white left rail with indigo active pills, mobile drawer, canvas
  content; `PageHead` (title + lede, no eyebrow).
- `Ledger` — `FigureStrip` (hairline-divided figures), `Panel` (white card), table
  primitives.
- `ScoreBar` — section score as a filled bar with the pass threshold marked as a tick.
- `SpeakButton` — Web Speech / pre-rendered MP3 player with a guaranteed transcript
  fallback and silent-failure detection.

## Motif classes (kept names, modern styling — `app/globals.css`)
- `.ledger` — white card: 1px hairline, 14px radius, soft two-layer shadow.
- `.btn` (`-primary` indigo w/ subtle shadow, `-ghost` white+border, `-danger` rose),
  `.field` inputs with an indigo focus ring.
- `.genko-cell` — clean indigo-wash rounded chip that frames a section kanji
  (語/文/読/聴). Topical for a JLPT product, no longer a manuscript square.
- `.q-square` — question-navigator tile: white/bordered when empty, **filled indigo**
  when answered, indigo ring when current, amber when flagged. Mono numerals.
- `.paper-grid` — faint slate dot-grid backdrop for auth / section-intro grounds.
- `.timer-critical` — rose pulse in the final two minutes. `.rise` — one entrance.
- All animation disabled under `prefers-reduced-motion`.

## Responsive scope (deliberate, not a gap)
Two surfaces are responsive from 375px up; everything else is desktop/laptop only.

- **Responsive:** `/login`, the student **Practice** flow (`/student`,
  `/student/practice`, `/student/practice/[category]`, `/exam/[id]/practice`)
  and the practice results panel. Single column on phone, two-up from `sm`,
  full layout on desktop. Tap targets hold 44px: `.btn` gets a
  `min-height: 2.75rem` under `@media (pointer: coarse)`, the shell's nav rows
  use `pointer-coarse:min-h-11`, and the login fields/eye toggle are `h-11`.
- **Desktop only:** admin dashboard, teacher dashboard, Build Exam, Question
  Bank, and the proctored exam flow (`/exam/[id]`, `/exam/[id]/take`). The
  proctoring floor — fullscreen lock and tab-switch detection — is unreliable
  in mobile browsers, so a phone layout there would imply a guarantee the
  runtime cannot keep.
- The login ground switches on **orientation, not width**: a portrait viewport
  gets the 1.87:1 art *contained* and bottom-anchored (waves on the floor, the
  学 whole) over a gradient sampled from the image's own top edge; landscape
  keeps the original `bg-cover bg-left-top`. Orientation is what actually
  decides whether a cover crop slices the 学.

## Structure (unchanged from the build)
- `/` split-screen sign-in: indigo gradient brand panel + white login card (email /
  password + one-click demo accounts).
- `/admin/*`, `/teacher/*`, `/student/*` inside the shell.
- `/exam/[id]` start (rules + proctoring), `/exam/[id]/take` the exam room,
  `/exam/[id]/result` immediate verdict — all outside the shell, focus-first.

The direction contract is emitted as an HTML comment at the top of `<body>` in
`app/layout.tsx` (seed: professional-canon, Modern EdTech).
