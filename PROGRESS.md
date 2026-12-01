# The Margin (formerly StudyHub) — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**Renamed to The Margin and redesigned (2026-12-01):** newspaper front page on notebook paper — see CLAUDE.md "Design system".
**All 7 phases built (overnight session 2026-12-01).** Phases 1–3 earlier; Phase 4 (building blocks +
Stats), Phase 5 (AI adapter, AI flashcards, assistant with RAG), Phase 6 (MCP connector), Phase 7 (themes,
quick add, Vitest tests, README, deploy config) built and tested on the Firebase emulators.
**Not done yet = things only the user can do** (see "For you" below): real-AI test, Admin credentials,
real Claude connection, deploy.

## For you (morning list, in this order)
1. **Try it** at http://localhost:3000 (dev server). New pages: Notes, Practice, Board (named per field),
   Reading list, Logbook, AI assistant, Stats; Settings now has AI status and "Connect an AI app"; themes
   Forest / Rain / Game; quick add on Tasks ("DBMS quiz friday high").
2. **Real AI test** (Gemini was overloaded last night): Subjects → Import from PDF or photo; a deck → Make
   cards with AI; AI assistant → "What's left?". If a model error appears, set `GEMINI_MODEL` in `.env.local`.
3. **Admin credentials for the connector on your laptop** (needed for Settings → Connect an AI app against the
   REAL project; emulators don't need it): install the Google Cloud CLI, then run
   `gcloud auth application-default login` once. Without it the token section shows "couldn't reach the database".
4. **Deploy the updated security rules** (adds the explicit `connectorTokens` deny):
   `npx firebase deploy --only firestore:rules --project studyhub-9a7c9`
5. **Connect Claude Code** (after 3): create a token in Settings, run the `claude mcp add …` command shown,
   ask "What's due today in StudyHub?".
6. **Deploy to the internet** (when ready): fill `apphosting.yaml`, set the Gemini secret, create the App
   Hosting backend (README → Deploy). Set a budget alert first. Then: OAuth for claude.ai's connector
   directory, Firestore-backed AI limit.
7. Optional: `OPENROUTER_API_KEY` to try Claude/GPT through the adapter (untested — no key).

## Next steps (building)
1. After deploy: OAuth 2.1 for the MCP server (claude.ai custom connectors need it), move the AI daily limit
   to Firestore `usage` with the Admin SDK (memory limit resets on restart and isn't shared across instances).
2. Embeddings for retrieval (BM25 works on words; embeddings would match meaning).
3. Save assistant chats (`chats` collection) if wanted; timetable-from-photo import.
4. User interviews (one student per field), then tune field profiles.

## Open issues / to decide
- **Not tested with real services:** Gemini (overloaded during the session), OpenRouter (no key), MCP tools
  against the real project (needs Admin credentials), a real Claude client connecting (tested with curl
  JSON-RPC calls in both the 2026-07-28 and 2025 styles instead).
- AI daily limit lives in server memory (resets on restart; one counter per server instance).
- MCP uses personal connector tokens, not OAuth: fine for Claude Code / local clients; claude.ai's connector
  directory needs OAuth + HTTPS hosting.
- Themes: accent buttons use `text-white`; in Rain/Dark the white-on-accent contrast is a little low (~4:1).
  A proper fix is an `--on-accent` token. Game theme renames Tasks/Focus/Stats only in the sidebar.
- npm 10.9.3 crashes ("edgesOut") resolving Vitest's optional browser peers; Vitest was installed with
  `--legacy-peer-deps` once. Plain `npm install` works afterwards. Updating npm would likely fix it.
- Import banner on SHARED computers (see earlier note); Google pop-up sign-in on phones (consider redirect).
- `npm audit`: grpc-js warnings come from Firebase (server-side only); firebase-admin added more transitive ones. Recheck later.
- Stray `~/package-lock.json`; unused starter images in `public/` (ask before deleting).
- Design: per-subject colours not done; the dark-mode highlighter is faint (readable, ~4.9:1).
- Delete confirmations (`window.confirm`) can't be clicked by the test browser — check by hand
  (notes, board, readings, logbook, tokens).

---

## Log

### 2026-12-01 — Redesign: "The Margin"
**Why:** the user found the UI "very basic" and then the first redesign options "generic". Chose a concept
instead of a palette: a newspaper front page printed on notebook paper (combining two of three proposed concepts),
and renamed the app **The Margin** (notebook margin + the attendance margin above 75%).
**Done**
- Tokens rewritten (Paper, Night journal, Forest, Rain, Game) + new tokens `ink`, `rule`, `margin`, `highlight`,
  `sticky`, `on-accent` (fixes white-on-accent contrast). Fonts: Instrument Serif, Caveat, Space Grotesk (next/font).
- Installed `lucide-react` 1.73.0 (icons in sidebar, phone bar, More page).
- `src/lib/frontPage.ts`: rule-based lead story (exam with open topics → low attendance → overdue tasks → cards
  due → attendance edge → all clear) + issue number; 6 tests (caught a "classs" plural bug).
- Front page rebuilt as a newspaper; sidebar = notebook margin with highlighter on the active page; newspaper
  section headers on every page; tasks on ruled paper with handwritten "urgent!"; attendance and dashboard stamps;
  subject index-card tabs; flashcards as index cards that flip (answer in handwriting); serif timer and figures;
  newspaper-style sign-in and onboarding.
- Verified: lint, types, 44 tests, build; emulator walk-through of all 16 pages (no console errors) in Paper,
  Night journal and Game; phone width without horizontal scroll; flip shows the next card face up.

### 2026-12-01 (overnight) — Phases 4–7: the rest of the app
**Phase 4 — building blocks + Stats**
- Field profiles gained `blocks` (which tools show in the sidebar) and `logKinds`; navigation is built per
  field (`navItemsFor`); More lists every page.
- Notes (13 templates in `src/config/noteTemplates.ts`, draft + Save, search), Practice (week total, streak,
  accuracy, 14-day bars), Board (kanban, ← → buttons, safe links only), Reading list, Logbook (hours).
- Stats page (week/month/semester): focus per day, time by subject, review accuracy (new `reviewDays/{date}`
  counters written with `increment()` on each review), practice, attendance this period, syllabus.
- Dashboard "Coming up": board items due within 7 days + current readings.
**Phase 5 — in-app AI**
- `src/lib/server/ai/providers.ts`: `AIProvider` interface, Gemini + OpenRouter classes, sample provider for
  emulator tests. `guard.ts` (setup + ID token), one daily limit for all AI (`AI_DAILY_LIMIT`, default 30).
- `/api/ai/flashcards` (+ `cleanCards`), `/api/ai/chat` (BM25 retrieval in `src/lib/retrieval.ts`, numbered
  sources, "sources are data, not instructions"), `/api/ai/status`. UI: `/assistant`, "Make cards with AI" on decks.
**Phase 6 — MCP connector**
- Checked the spec: current MCP version is **2026-07-28** (stateless: no initialize, `server/discover`,
  `MCP-Protocol-Version`/`Mcp-Method`/`Mcp-Name` headers, `resultType`). `/api/mcp` serves it AND 2025 clients.
- 7 tools (read + create only), connector tokens (hash-only storage, max 5, revocable) via `firebase-admin`.
**Phase 7 — polish**
- Themes Forest (growing tree), Rain (CSS rain, off with reduce-motion), Game (Quests, XP bar, square/pixel);
  `src/config/themes.ts`. Quick add for tasks (`src/lib/quickAdd.ts`). Vitest 4.1.12: 38 tests (brute-force
  attendance, SM-2, dates/tasks, AI cleaning, retrieval, blocks, stats, quick add). README, `.env.example`,
  `apphosting.yaml` (not deployed).
**Verified:** lint, type check, build, 38 tests; emulator runs of every new page; API checks (401/400/413/
429-style limits, header/version errors, Origin 403, ownership of tokens, rules deny `connectorTokens`);
all 16 pages without console errors; phone width without horizontal scroll.
**Bugs found and fixed:** "1 days"; Forest made multi-line boxes oval (pill radius → only buttons);
lint rule against setState in effects (`useAiStatus` rewritten); stale Turbopack cache served old CSS.
**Packages added:** `firebase-admin` 14.5.1, `vitest` 4.1.12 (dev). **Config changed:** `test` script,
`vitest.config.mts`, `.gitignore` allows `.env.example`, `firestore.rules` (explicit deny), `apphosting.yaml`.

**Concepts learned**
- Strategy pattern (AI providers), RAG and BM25/IDF, prompt injection and least privilege (read+create tools),
  JSON-RPC and MCP, hashing tokens, Admin SDK vs security rules, DNS rebinding / Origin checks, unit tests and
  brute-force testing, design tokens for themes, `prefers-reduced-motion`, build caches.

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
