# StudyHub — project instructions

@AGENTS.md

## Start of every session
1. Read `PLAN.md` (the full plan and all decisions) and `PROGRESS.md` (what's done, what's next).
2. Continue from "Next steps" in `PROGRESS.md` unless I say otherwise.
3. When a decision changes, update `PLAN.md`. After each working step, update `PROGRESS.md`.

## What this is
An all-in-one study app (tasks, focus timer, flashcards with SM-2, attendance, syllabus, trackers, AI) that
sets itself up per field of study. Built in 7 phases — see `PLAN.md` §9. Owner is a 2nd-year B.Tech CSE (AIML)
student learning as we go, so code must stay readable and explainable line by line.

## Stack (check versions in package.json)
- Next.js 16 (App Router, `src/` dir, Cache Components + Partial Prefetching on in `next.config.ts`),
  React 19, TypeScript (strict), Tailwind CSS 4 (configured in CSS, no tailwind.config file).
- This Next.js is newer than most training data: read `node_modules/next/dist/docs/` before using an API.
- Phase 1 stores data in the browser (localStorage). Firebase (Auth, Firestore, Storage, App Hosting)
  arrives in Phase 2. AI in Phase 5, MCP connector in Phase 6.

## Commands
- `npm run dev` — dev server on http://localhost:3000
- `npm run lint` — ESLint
- `npx tsc --noEmit` — type check
- `npm run build` — production build
Verify with lint + type check + build, and check the page in the browser, before saying something works.

## Project structure
- `src/app/` — routes. A folder with `page.tsx` is a URL (`src/app/tasks/page.tsx` → `/tasks`).
  `layout.tsx` wraps every page (sidebar lives there).
- `src/components/` — reusable UI pieces (Sidebar, PageHeader, …).
- `src/config/` — data that drives the UI (e.g. `navigation.ts`); later field profiles and themes.
- `src/hooks/` — React hooks: `useLocalStorage<T>(key, fallback)` for saved data (pass a module-level
  constant as fallback), `useToday()` for the user's date (null on the server — render a placeholder).
- `src/lib/` — plain logic with no UI (dates, tasks, later SM-2 and attendance maths). Keep these pure and testable.
  Dates are local "YYYY-MM-DD" keys from `src/lib/dates.ts`; never use `toISOString()` for a day.
- Don't call `new Date()` during render in client components: Next.js fails the build. Use `useToday()` or
  read the time inside event handlers.
- Imports use `@/` for `src/` (e.g. `@/components/Sidebar`).

## Conventions
- **Design tokens only.** Colours/radii come from CSS variables in `src/app/globals.css`, used through
  Tailwind classes like `bg-surface`, `text-text-muted`, `border-border`, `bg-accent-soft`, `rounded-card`,
  `rounded-control`. Never hard-code hex colours in components — themes depend on this.
- Add `"use client"` only to components that need state, event handlers or browser APIs.
- Readable code: meaningful names, no clever one-liners, short comments that explain *why*.
- No new npm packages without asking first (say what and why).
- Ask before commits, pushes, deleting files, and config changes (package.json scripts, tsconfig,
  next.config, .env).
- Never commit secrets; `.env*` is gitignored.

## Known quirks
- The Claude preview tool may look for `.claude/launch.json` in an old folder. If `preview_start` fails,
  run `npm run dev` in the background and open http://localhost:3000 by URL.
- `next dev` re-adds its block to `AGENTS.md`; keep that file committed.
