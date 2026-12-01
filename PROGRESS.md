# StudyHub — Progress log

Read this with `PLAN.md` at the start of each session. Newest entries at the top.

## Current status
**Phase 1 — in progress.** Layout and design tokens done. Next: Tasks module.

| Phase 1 step | Status |
|---|---|
| Project setup (git, Next.js, Tailwind, ESLint) | ✅ Done |
| App layout (sidebar / phone bottom bar) + design tokens (Minimal light/dark) | ✅ Done |
| Tasks (add, complete, priority, due date, subject tag, subtasks, repeat, filters; localStorage) | ⏳ Next |
| Focus timer (Pomodoro/custom, linked to task, sessions logged) | Pending |
| Flashcards (decks, cards, SM-2 review, quiz mode) | Pending |
| Dashboard wired to real data | Pending |

## Next steps
1. Build the Tasks module: a `src/lib/` storage helper for localStorage, task type, list with
   Overdue / Today / This week filters, add form, complete, delete.
2. Then focus timer, then flashcards + SM-2 (SM-2 and storage logic in `src/lib/`, unit-testable).
3. Fill the dashboard stat tiles with real data.

## Open issues / to decide
- Final app name ("StudyHub" is a placeholder).
- Unused starter images in `public/` (next.svg, vercel.svg, …) — can be deleted (ask first).
- Icons: nav is text-only for now. Option later: `lucide-react` icon package (ask before installing).
- Testing setup (e.g. Vitest) for SM-2 and attendance maths — decide before writing SM-2.
- Before Phase 2: set a Google Cloud budget alert. Before Phase 5: create a Gemini API key.

---

## Log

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
