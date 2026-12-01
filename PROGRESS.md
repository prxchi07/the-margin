# StudyHub — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**Phase 1 — in progress.** Layout, design tokens and Tasks done. Next: Focus timer.

| Phase 1 step | Status |
|---|---|
| Project setup (git, Next.js, Tailwind, ESLint) | ✅ Done |
| App layout (sidebar / phone bottom bar) + design tokens (Minimal light/dark) | ✅ Done |
| Tasks (add, complete, priority, due date, subject tag, subtasks, repeat, filters; localStorage) | ✅ Done |
| Focus timer (Pomodoro/custom, linked to task, sessions logged) | ⏳ Next |
| Flashcards (decks, cards, SM-2 review, quiz mode) | Pending |
| Dashboard wired to real data | Pending |

## Next steps
1. Focus timer: Pomodoro (25/5) + custom lengths, pick a task to focus on, log sessions with
   `useLocalStorage("studyhub.focusSessions", …)`. Timer must use timestamps (not counting ticks) so it
   stays accurate when the tab is in the background.
2. Flashcards + SM-2 (SM-2 logic in `src/lib/`, unit-testable).
3. Fill the dashboard stat tiles with real data (use `useToday` + `useLocalStorage`).

## Open issues / to decide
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
