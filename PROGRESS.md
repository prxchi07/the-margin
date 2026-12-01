# StudyHub — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**Phases 1, 2 and 3 — done.** Phase 3 (subjects, syllabus, timetable, attendance + bunk calculator) tested
on the Firebase emulators. Real project `studyhub-9a7c9` is set up and rules are deployed; confirm real
Google sign-in works (the user was fixing a stray `"` in the API key in `.env.local`).
**AI syllabus import (moved up from Phase 5) — built and tested on emulators with a sample answer;
needs the user's `GEMINI_API_KEY` in `.env.local` to try with a real PDF/photo.**
**Next: Phase 4 — building blocks (templated notes, practice tracker, trackers/kanban, reading list,
logbook) driven by field profiles, plus a Stats page.**
Decided 2026-12-01: Firebase before AI flashcards.

| Phase 1 step | Status |
|---|---|
| Project setup (git, Next.js, Tailwind, ESLint) | ✅ Done |
| App layout (sidebar / phone bottom bar) + design tokens (Minimal light/dark) | ✅ Done |
| Tasks (add, complete, priority, due date, subject tag, subtasks, repeat, filters; localStorage) | ✅ Done |
| Focus timer (Pomodoro/custom, linked to task, sessions logged) | ✅ Done |
| Flashcards (decks, cards, SM-2 review) | ✅ Done (quiz mode moved to Phase 5, AI-generated) |
| Dashboard wired to real data | ✅ Done |

## Next steps
1. **Confirm real sign-in** on `studyhub-9a7c9` (if it fails, the error now shows the Firebase code).
   Firebase setup facts: web app `studyhub-web`, Firestore `(default)` Standard edition in **nam5 (US)** —
   DECIDED to keep it (location can never change; ~0.2–0.3 s extra per sync, hidden by the offline cache).
   CLI is logged in; rules deployed with `npx firebase deploy --only firestore:rules --project studyhub-9a7c9`.
2. **Real AI import test:** user creates a Gemini API key (Google AI Studio), adds `GEMINI_API_KEY=` to
   `.env.local` (no `NEXT_PUBLIC_`), then imports a real Amizone syllabus PDF and a phone photo. Check the
   model name still works (`GEMINI_MODEL` to change it) and how accurate units/topics/codes are; tune the
   prompt in `src/lib/server/gemini.ts` if needed. Possible follow-up: timetable-from-photo import.
3. **Phase 4** (see PLAN.md §4): the 5 building blocks (`notes`, `practice`, `trackers`, `readings`, `logs`
   collections, each `kind` + `fields{}`), named per field profile (`trackerLabel`, `noteTemplates`,
   `practiceKinds`), Stats page (focus hours per day/subject, flashcard accuracy, attendance history).
4. **Also pending:** test setup (Vitest — ask before installing) and real unit tests for SM-2, attendance
   maths (the brute-force check is a good test to keep), tasks, dates, syllabus, timetable.

## Open issues / to decide
- Import banner: the "handled" flag is per account, so on a SHARED computer a second person signing in
  would be offered the first person's old browser data. Fine for personal laptops; consider clearing the
  browser copy after a successful import, or asking "Is this your data?".
- The Google sign-in pop-up itself hasn't been clicked through (the test pane can't do pop-ups) — check
  with the real project. Consider a redirect fallback if pop-ups are blocked on phones.
- `npm audit`: 4 "high" in `@grpc/grpc-js` (pulled in by Firestore, used only when Firestore runs in
  Node.js — not in this browser app). Only "fix" is downgrading Firebase to 2022's v9 — not done. Recheck
  when Firebase updates. The other 15 moderate are in dev tools (`firebase-tools`).
- Stray `~/package-lock.json` in the home folder makes Next print a warning; harmless (ask before deleting).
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

### 2026-12-01 — AI syllabus import (PDF or photo) with review
**Done**
- Decided: keep manual entry AND add AI import; AI only fills a draft the user reviews and edits.
- No new packages: Gemini called with `fetch`; ID tokens verified via Identity Toolkit REST.
- Docs check: ai.google.dev now redirects to aistudio.google.com; `responseSchema` is marked deprecated and
  the docs didn't clearly confirm the replacement, so we use JSON mode + our own validation, and make the
  model a setting (`GEMINI_MODEL`, default `gemini-3.8-flash`, marked Stable on the models page).
- Route `POST /api/import-syllabus` with checks in cheapest-first order; `cleanExtraction` validates AI JSON.
- `SyllabusImport` UI: upload (PDF/photo, 10 MB) → review (edit name/code/credits, units, topics one per
  line, untick, "new subject" vs "add units to existing" — auto-matched by code/name) → save via the same
  functions as manual entry.
- Tests: cleaning step vs garbage/messy/oversized answers (throwaway script, all pass); API checks on the
  emulator build — no/fake token 401, .txt 415, 11 MB 413, no file 400, 3 OK then 429 with limit 3,
  GET 405; UI flow with the sample answer — match to existing subject (case-insensitive code), cleaning
  visible in review, edits saved, merge added 9 topics without a duplicate subject; no console errors.
- NOT yet tested with the real Gemini API (no key yet).

**Concepts learned**
- Route Handlers (server API), HTTP status codes (400/401/405/413/415/429/502), verifying ID tokens on the
  server, keeping secrets out of `NEXT_PUBLIC_`, multimodal AI input as base64, JSON mode, validating
  untrusted AI output, rate limiting, human-in-the-loop design, `server-only`.

### 2026-12-01 — Phase 3: subjects, syllabus, timetable, attendance
**Done**
- Logic (`src/lib/`): `attendance.ts` (summary, can-skip / must-attend with an epsilon for float error,
  levels none/safe/edge/low, floor-rounded %, advice sentence, per-subject rule fallback), `syllabus.ts`
  (units/topics, immutable add/toggle/remove, progress), `subjects.ts` (Subject type with counters, next exam),
  `timetable.ts` (slots Mon=0…Sun=6, per-day sorting, deterministic record id `date_slotId`, 12-hour times),
  `dates.ts` (+ `daysBetween`, `dayOfWeek`).
- Tested with a throwaway Node script, incl. a brute-force proof that can-skip/must-attend are exactly
  right for 7 rules × every attended/total up to 60 classes.
- Data: `useSubjects` (add = save, edit = merge update), `useTimetable`, `useAttendanceRecords`;
  `useAttendanceActions` writes record + counters in one batch with Firestore `increment()` (re-marking a
  timetable class replaces its record and adjusts counters by the difference); deleting a subject removes
  its records and slots. `useUserCollection` gained `update(id, changes)`.
- Pages: `/subjects` (add with validation, cards with attendance meter, syllabus %, next exam),
  `/subjects/[subjectId]` (tabs: Syllabus editor, Attendance with extra-class marking + history/remove,
  Details incl. own min % and exam dates, delete), `/attendance` (mark any day's timetable classes in one tap,
  all subjects worst-first, weekly timetable editor), `/more` (phone list of all pages).
- Dashboard: attendance section (classes today, low/edge subjects with advice). Tasks: subject suggestions
  from your subjects (`<datalist>`). Phone bar: Home, Tasks, Attend, Cards, More.
- Verified on emulators: subject validation, per-subject 80% rule, timetable incl. end-before-start check,
  marking + re-marking (no double count), worst-first order, advice maths on screen, extra class + remove
  (6/7 → 85% → back to 6/6), other-device increment preserved through syllabus/details edits (6/6),
  dashboard warning, cascade delete, phone layout (no horizontal scroll), no console errors.

**Bug found and fixed:** two quick syllabus edits (or subtask ticks) lost the first edit — the second was
built from the value before the first had come back from Firestore. New `useChainedEdits` hook: for 2 s after
your own edit, the next edit builds on your latest result. Used by the syllabus editor, exam dates and task
rows. Re-tested: three fast topic adds and two fast ticks all saved.

**Concepts learned**
- Floating-point error and epsilons; why to round percentages down; brute-force testing of formulas;
  atomic `increment()` vs read-modify-write; batched writes keeping records and counters in sync;
  deterministic ids for idempotent marking; race conditions between quick UI actions and async saves;
  `Omit<>`, `flatMap`, computed object keys, `<datalist>`.

### 2026-12-01 — Phase 2B: onboarding, field profiles, Settings
**Done**
- `src/config/fields.ts` — 7 field profiles + "Something else": label, "you'll get", tracker name, note
  templates, practice kinds, AI style, study tip. Most of it is used by Phase 3–5 modules; the dashboard tip
  already uses it.
- `src/lib/profile.ts` — Profile type/defaults (stored at `users/{uid}/settings/profile`), known universities
  (Amity → 75%), goal/theme labels, `parseAttendanceRule`, `firstName`. `useProfile()` in `useStudyData.ts`.
- Onboarding (`src/components/onboarding/`): 5 steps (about you + university + attendance %, field, course &
  year, goal, theme), skippable, validation, name pre-filled from Google, Amity pre-selected. `OnboardingGate`
  shows it until `onboardingDone`.
- Settings page `/settings`: profile form (field-only update), theme buttons (apply instantly), sign out
  (also fixes "no sign-out on phones"), "Run setup again". `ThemeApplier` sets `data-theme` on `<html>`.
- Dashboard: "Hi {name} · date · course" and the field's study tip.
- Phone bottom bar uses short labels (Home, Cards) so 5 tabs fit at 375px.
- `useUserDoc` gained `update(changes)` = `setDoc(..., { merge: true })`.
- Also: `<body suppressHydrationWarning>` (Grammarly attributes), sign-in errors show the Firebase code.
- Verified on emulators: full onboarding incl. invalid attendance, saved profile doc correct, Settings
  validation + save, theme switch + reload, Run setup again (pre-filled) + skip all, field change changes the
  dashboard tip, phone nav fits, no console errors. Lint, type check, build pass.

**Bug found and fixed:** the theme button saved a whole (out-of-date) copy of the profile, undoing a change
saved just before it — a "lost update". Small changes now use merge updates of only their own fields.

**Concepts learned**
- Config-driven design / Open-Closed principle, `Partial<T>`, multi-step forms with a draft, Firestore
  merge updates and the lost-update problem, `data-theme` + CSS variables for theming, hydration warnings
  caused by browser extensions.

### 2026-12-01 — Phase 2A tested on Firebase emulators
**Done**
- Emulator support: `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` connects to local Auth/Firestore; emulator
  config in `firebase.json`; emulator-only "sign in as test user" (anonymous) button. Recipe in CLAUDE.md.
- Security rules, 10/10 checks passed: own read/write/delete OK; other user read/write/list → 403;
  signed-out → 403; writing `usage` → 403; writing outside `users/` → 403.
- App against emulators: sign-in, import banner (correct counts) → data in Firestore, dashboard from
  Firestore, tasks add/complete/delete, a task written "from another device" appeared live without reload,
  deck + cards + review saved (reps/interval/due), deck delete removed its cards only, timer settings doc
  saved, sign-out → second user sees none of the first user's data. No permission errors in the console.
- Bug fixed: preset buttons saved their `label` into timer settings (spread copied every field).

**Lessons**
- The Claude browser pane opens sign-in pop-ups in the same tab, which breaks `signInWithPopup` there.
- macOS `sed` has no `\b`; use `perl -pi -e` for word-boundary replacements.
- Don't name a non-hook value `useX` — it reads like a React hook (`usingEmulators`).

### 2026-12-01 — Phase 2A: Firebase sign-in and Firestore data (untested against a real project)
**Done**
- Installed `firebase` 13.4 and `firebase-tools` 15.37 (dev).
- `src/lib/firebase.ts` — lazy, browser-only init; Firestore with persistent offline cache shared by tabs.
- Auth: `AuthProvider` + `useAuth` (Google pop-up sign-in), `AuthGate` (setup notice / checking /
  sign-in screen), `AccountMenu` in the desktop sidebar.
- Data: `useUserCollection`, `useUserDoc`, `useStudyData` (tasks, focus sessions, timer settings),
  `useFlashcards` rewritten on Firestore (deck delete = batched delete of deck + its cards).
  Tasks, Focus, Flashcards and Dashboard switched over with loading states; lists now sorted explicitly
  (Firestore doesn't keep insertion order). Running timer stays in localStorage (device-only).
- `ImportLocalData` banner: batch-imports Phase 1 browser data into the account once (copy kept as backup).
- `firestore.rules` + `firebase.json`; `.gitignore` covers Firebase CLI logs.
- Verified: lint, type check, build; in the browser without `.env.local`, every page shows the setup notice
  and there are no errors. Sign-in and Firestore NOT tested yet (needs the user's Firebase project).

**Decisions / lessons**
- Firebase web config is public by design; security = `firestore.rules`.
- Next's dev "instant navigation" check fails if a layout drops a page; `AuthGate` renders pages hidden
  instead. (`export const instant = false` on the root layout wouldn't cover navigation between pages.)
- `useUserCollection` tags its data with uid + collection so a different account never sees stale data.

**Concepts learned**
- React context, async/await + try/catch/finally, Firebase Auth, Firestore documents/collections,
  `onSnapshot` real-time listeners, batched writes, offline cache / latency compensation, security rules,
  `NEXT_PUBLIC_` env vars, bounded generics (`T extends { id: string }`).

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
