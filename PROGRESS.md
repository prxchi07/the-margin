# StudyHub — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**Phase 1 — done.** Next: Phase 2 (Firebase). Decided 2026-12-01: Firebase before AI flashcards.

| Phase 1 step | Status |
|---|---|
| Project setup (git, Next.js, Tailwind, ESLint) | ✅ Done |
| App layout (sidebar / phone bottom bar) + design tokens (Minimal light/dark) | ✅ Done |
| Tasks (add, complete, priority, due date, subject tag, subtasks, repeat, filters; localStorage) | ✅ Done |
| Focus timer (Pomodoro/custom, linked to task, sessions logged) | ✅ Done |
| Flashcards (decks, cards, SM-2 review) | ✅ Done (quiz mode moved to Phase 5, AI-generated) |
| Dashboard wired to real data | ✅ Done |

## Next steps
**Phase 2, chunk A — accounts and cloud data** (waiting on the user's Firebase console steps + install OK):
1. User: Firebase project, Web app, Google sign-in, Firestore (region asia-south1), budget alert,
   config values into `.env.local` (never committed).
2. Install `firebase` (web SDK) and `firebase-tools` (CLI, dev dependency) — needs OK.
3. `src/lib/firebase.ts` (init from `NEXT_PUBLIC_FIREBASE_*` env vars), auth context + `useAuth`,
   sign-in screen, account menu in the sidebar.
4. Firestore data hooks replacing localStorage for tasks, focus sessions, timer settings, decks, cards
   (`users/{uid}/…` as in PLAN.md §7). Keep the *running* timer state on the device.
5. One-time "import from this browser" for existing localStorage data.
6. `firestore.rules` (only your own `users/{uid}/**`; `usage` read-only), deployed with the CLI.
**Chunk B:** onboarding flow + field-profile system. **Also pending:** test setup (Vitest) and turning the
SM-2 throwaway checks into real unit tests.

## Open issues / to decide
- Flashcards: "Delete card" / "Delete deck" confirmations weren't clicked by automation — check by hand.
- Flashcards: opening a deck URL directly (reload on `/flashcards/<id>`) worked only after a manual nudge in
  the hidden test pane (see log). Confirm it loads normally in a real, visible browser tab.
- Focus: the chime wasn't heard during automated testing (no audio in the test browser) — check by ear.
- Focus: no browser notification when a phase ends in a background tab (tab title shows the countdown).
  Could add the Notifications API later (needs a permission prompt).
- Tasks: the delete confirmation (browser `confirm` box) wasn't tested by automation — check it by hand.
- Tasks: "quick add" that understands text like "Maths quiz Friday high" (from the mockup) is not built yet;
  the form uses separate date/priority fields for now.
- Final app name ("StudyHub" is a placeholder).
- Unused starter images in `public/` (next.svg, vercel.svg, …) — can be deleted (ask first).
- Icons: nav is text-only for now. Option later: `lucide-react` icon package (ask before installing).
- Testing setup (e.g. Vitest) for SM-2 and attendance maths — decide before writing SM-2.
- Before Phase 2: set a Google Cloud budget alert. Before Phase 5: create a Gemini API key.

---

## Log

### 2026-12-01 — Dashboard (Phase 1 complete)
**Done**
- `src/lib/stats.ts` — focus minutes on a day, study streak (consecutive days with a focus session,
  ending today or yesterday), long date label.
- `src/components/dashboard/Dashboard.tsx` — four stat tiles linking to their pages (tasks for today +
  overdue, focus today, cards due, streak), today's tasks (tick off from the dashboard), decks with due cards.
- Verified with seeded data: all numbers correct, ticking a task updates counts, phone layout, no console errors.
- Lesson: TypeScript keeps a null check's narrowing inside an arrow function created after the check,
  but not inside a hoisted `function` declaration.
- Workflow: user asked to work in bigger chunks (see CLAUDE.md "Pace").

### 2026-12-01 — Flashcards with SM-2
**Done**
- `src/lib/sm2.ts` — SM-2 with Anki-style buttons: Good = 1 day → 6 days → interval × ease; Hard = ×1.2
  (never above Good); Easy ≥ Good + 1 (×1.3); ease from SM-2's formula (Hard −0.14, Good 0, Easy +0.10),
  Again −0.20 and back into today's queue; ease floor 1.3. `nextIntervals` powers the button labels.
- `src/lib/flashcards.ts` — Deck/Card types (Card = own fields & ReviewState), create, isDue, isNew, dueCards.
- `src/hooks/useFlashcards.ts` — all deck/card reads and writes in one place (keys `studyhub.decks`,
  `studyhub.cards`); deleting a deck also deletes its cards. Phase 2 swaps this file to Firestore.
- Pages: `/flashcards` (`DeckList`: create deck, due/new counts) and `/flashcards/[deckId]` (`DeckView`:
  stats, add/edit/delete cards via `CardForm`/`CardRow`, `ReviewSession` with Space + 1–4 shortcuts,
  "Again" re-queues the card, end-of-session summary).
- Tested SM-2 with a throwaway Node script (`node --experimental-strip-types`, no install): 1→6→15 days,
  ease changes, Again reset, ease floor, button order, year rollover, interval labels. All passed.
- Verified: lint, type check, build; in the browser: create deck, validation, add cards, review with keyboard,
  Again re-queue, stored ease/interval/due values match SM-2, edit keeps review history, unknown deck message.

**Decisions / lessons**
- Dynamic route `[deckId]` + Cache Components: the id is only known at request time, so the page wraps
  `DeckView` in `<Suspense>` and `DeckView` reads the id with `use(params)`.
- `npx tsc --noEmit` can fail on `PageProps<"/new/route">` until `npm run build` (or `next dev`) has
  generated route types. Build first, then type check.
- The Claude browser pane, when hidden, didn't reveal streamed Suspense content (React waits for an
  animation frame). Not an app bug; check in a visible tab.
- Quiz mode moved to Phase 5 (AI-generated questions).

**Concepts learned**
- SM-2 spaced repetition; intersection types (`A & B`); dynamic routes and `use(promise)`; Suspense
  boundaries; destructuring (`const [, ...rest] = queue`); lazy `useState(() => …)`; keyboard shortcuts with
  `useEffectEvent`; keeping data access in one hook so the storage can change later.

### 2026-12-01 — Focus timer
**Done**
- `src/lib/timer.ts` — phases (focus / short break / long break every 4th session), start, pause,
  switch phase, next phase, minutes focused, clock formatting. Timer stores `endsAt` (a timestamp) and
  computes time left, so it never drifts in background tabs and survives reloads.
- `src/lib/sound.ts` — two-note chime made with the Web Audio API (no sound files).
- `src/components/focus/` — `FocusTimer` (state, ticking, buttons, task picker, tab-title countdown),
  `TimerRing` (SVG progress ring), `TimerSettingsPanel` (25/5, 50/10, custom with validation, chime toggle),
  `TodaySessions` (today's log and total).
- Storage keys: `studyhub.timer`, `studyhub.timerSettings`, `studyhub.focusSessions`.
- Behaviour: focus ends → session logged + break starts by itself; break ends → focus waits for Start;
  "Finish early" logs the minutes done; Reset restarts the phase.
- Verified: lint, type check, build; in the browser: start/pause/resume, tab title, timer keeps running
  while on another page, phase end logs session and auto-starts break, skip break, presets, custom-length
  validation, long break after the 4th session, no console errors.

**Decisions / lessons**
- `useEffectEvent` (React 19.2+) lets the interval read the latest state without restarting every tick.
- The React lint rule `react-hooks/purity` blocks impure calls like `Date.now()` where it thinks render
  happens; `switchPhase` takes `startAt: number | null` so idle switches don't need the time at all.

**Concepts learned**
- Timestamps vs counters for timers; `setInterval` + cleanup; `useEffectEvent`; SVG stroke-dash trick
  for progress rings; Web Audio basics; `reduce()` for totals.

### 2026-12-01 — Tasks module
**Done**
- `src/hooks/useLocalStorage.ts` — generic hook that saves any value in localStorage, built on
  `useSyncExternalStore` (no hydration mismatch; updates all components and other tabs).
- `src/hooks/useToday.ts` — today's date in the user's time zone; `null` on the server; re-checks every minute.
- `src/lib/dates.ts` — local "YYYY-MM-DD" date keys (not `toISOString`, which is UTC and would be wrong
  for 5.5 h every night in India), `addDays`, friendly labels (Today / Tomorrow / 28 Nov).
- `src/lib/tasks.ts` — Task types; create, filter (Today incl. overdue / This week / Overdue / All / Done),
  sort (due date, then priority), complete (repeating tasks move to their next date and reset subtasks), reopen.
- `src/components/tasks/` — `TaskList` (state + filter chips with counts), `AddTaskForm` (validation, more
  options for subject/repeat), `TaskItem` (checkbox, details line, priority pill, subtasks, delete with confirm).
- Verified: lint, type check, build pass; in the browser: validation, add, overdue label, sort order, repeat
  (daily task moved forward), subtasks, Done filter, data survives reload, no console errors.

**Decisions / lessons**
- Next.js (Cache Components) refuses to build when `new Date()` runs during prerender in a client component —
  "today" must come from the browser, hence `useToday`.
- Storage keys are namespaced: `studyhub.tasks`. Phase 2 will move this data to Firestore.

**Concepts learned**
- Generics (`useLocalStorage<T>`), union types, `Pick<>`, spread `{ ...task }` and immutable updates,
  controlled form inputs, `useSyncExternalStore` / Observer pattern, hydration, local time vs UTC.

### 2026-12-01 — Planning + Phase 1 start
**Done**
- Full planning: features, stack, 7 fields + profile system, themes, AI + MCP design, Firestore data model,
  mockups of all 11 screens → `PLAN.md`.
- Created `~/study-hub`, `git init` (branch `main`).
- Scaffolded Next.js 16.4.6 + React 19.3 + TypeScript + Tailwind 4 + ESLint (`create-next-app`, `--disable-git`).
- Design tokens in `src/app/globals.css` (Minimal theme, light + dark, `data-theme` hook for a manual switch later).
- Layout: `Sidebar` (client component, highlights active page; bottom bar on phones), `PageHeader`,
  nav items as data in `src/config/navigation.ts`.
- Placeholder pages: Dashboard, Tasks, Focus, Flashcards.
- Verified: lint, type check and production build pass; checked desktop, phone and dark mode in the browser;
  no console errors.
- Added project `CLAUDE.md` and this file.

**Decisions**
- Attendance minimum is customisable (university default + per-subject override), not hard-coded 75%.
- Immersive themes (Forest, Rain, Game) via design tokens + theme packs; Minimal ships first.
- In-app AI (Gemini first) **and** MCP connector, both using one shared "study actions" layer.
- No Amizone scraping in v1.
- Sidebar wrapped in `<Suspense>` because Cache Components requires it for `usePathname` on dynamic routes.

**Concepts learned**
- Design tokens / CSS variables; Tailwind `@theme inline`.
- Server vs client components (`"use client"`), file-based routing, the root layout, `@/` import alias.
