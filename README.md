# The Margin

_Your semester, printed fresh each day._

An all-in-one study app that **sets itself up for your field of study**: tasks, focus timer, flashcards
with spaced repetition, subjects and syllabus, attendance with a bunk calculator, notes, practice
tracking, boards, stats — plus AI inside the app and an **MCP connector** so Claude can use your data.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, three.js / React Three Fiber and Firebase (Auth, Firestore, Storage).

**Design:** a newspaper front page printed on notebook paper. Serif headlines (Instrument Serif), handwritten
margin notes (Caveat), ruled lines, a red margin, highlighter, attendance "stamps", sticky notes and flashcards as
index cards that flip. The front page's lead story is written from your own data by rules in `src/lib/frontPage.ts`.

## Features

| Area | What it does |
|---|---|
| Onboarding | 7 fields of study (Engineering, Medical, Commerce, Management, Law, Sciences, Arts) + Other. Your field decides which tools appear, what the board is called and which note templates come first. |
| Front page | A newspaper-style dashboard: a lead story about what matters most today (close exam, low attendance, overdue tasks…), today's list, focus, attendance stamps, cards due. |
| Tasks | Priorities, due dates, subtasks, repeating tasks, filters. **Quick add**: "DBMS quiz friday high". |
| Focus timer | Pomodoro or custom lengths, linked to a task, sessions logged. Survives reloads. |
| Flashcards | Decks, **SM-2 spaced repetition**, keyboard review, **AI-generated cards** (reviewed before saving). |
| Subjects | Syllabus checklist per unit, exam dates, credits. **AI import** from a syllabus PDF or photo. |
| Attendance | Weekly timetable, one-tap marking, % per subject, "can skip 2" / "attend next 3". Minimum % is customisable (Amity 75% by default) with per-subject overrides. |
| Building blocks | Templated notes (lab record, case brief IRAC, essay outline…), practice tracker, kanban board, reading list, logbook. |
| AI assistant | Answers from **your** syllabus and notes (RAG with BM25 retrieval) and shows its sources. Gemini or OpenRouter. |
| Stats | Focus per day, time by subject, review accuracy, practice, attendance and syllabus progress. |
| Field skins | Each field gets its own WebGL 3D scene (servers and git graph, DNA and a beating heart, scales of justice that tip with your attendance…), background texture, widgets, timer and words. |
| Themes | 14 themes from one registry: Paper, Night journal, Forest, Rain, Game, Space, Ocean, Sakura, Lo-fi café, Neon city, Snow day, Autumn, Terminal… with animated backgrounds. |
| Grades | Marks per assessment, projected grade, "needs 52/70 in the end-term", SGPA/CGPA with past semesters and a target. |
| Calendar | Month view of exams, deadlines and holidays, plus an automatic revision plan from your open syllabus topics. |
| Reminders | One-tap marking of classes that just ended; optional notifications (PWA). |
| Sharing | Share a deck or your timetable with an 8-character code; classmates import a copy. |
| Demo | "Try the demo" fills a guest account with a sample semester dated from today. |
| Your data | Export everything as JSON; delete your account and all data. |
| MCP connector | Claude (and other MCP clients) can read your overview, subjects, syllabus, tasks and notes and create tasks/flashcards. No deletes. |

## Architecture (short)

```
Browser (React client components)
  ├─ Firestore SDK ──► Firestore  users/{uid}/…   (security rules: owner only)
  └─ fetch + ID token ──► Next.js route handlers (server only)
                           ├─ /api/import-syllabus, /api/ai/*  ──► AIProvider (Gemini | OpenRouter)
                           ├─ /api/connector/tokens  (create/list/revoke connector tokens)
                           └─ /api/mcp  ◄── Claude / other MCP clients (Bearer connector token)
                                 └─ Firebase Admin SDK, always scoped to the token owner's uid
```

- `src/lib/` — pure logic (dates, tasks, SM-2, attendance maths, retrieval, quick add…), unit-tested.
- `src/hooks/` — data hooks (`useTasks`, `useSubjects`, …); components never touch Firestore paths.
- `src/config/` — field profiles, navigation, note templates, theme extras (config-driven design).
- `src/lib/server/` — server-only code: token checks, rate limit, AI adapter, Admin SDK, MCP tools.
- Design tokens (CSS variables) in `src/app/globals.css`; every theme is just another set of values.

## Run it locally

Requirements: Node.js 22+, a Firebase project (Auth with Google sign-in, Firestore).

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

`.env.local` (never commit it):

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` (API key, auth domain, project id, app id, storage bucket, sender id) | Sign-in and data. Public web config. |
| `GEMINI_API_KEY` | AI features (server only — no `NEXT_PUBLIC_` prefix!). Optional `GEMINI_MODEL`. |
| `OPENROUTER_API_KEY` | Optional second AI provider (Claude, GPT, … through OpenRouter). Optional `OPENROUTER_MODEL`. |
| `AI_DAILY_LIMIT` | AI requests per user per day (default 30). |
| `APP_TIMEZONE` | Used by the MCP tools for "today" (default `Asia/Kolkata`). |

The MCP connector and connector tokens use the **Firebase Admin SDK**. Locally against the real project it
needs credentials once: `gcloud auth application-default login` (or a service-account file in
`GOOGLE_APPLICATION_CREDENTIALS`, never committed). On App Hosting it works automatically.

## Scripts

```bash
npm run dev     # dev server
npm run lint    # ESLint
npm test        # Vitest unit tests
npm run test:e2e  # Playwright end-to-end tests (against the Firebase emulators)
npm run build   # production build
npx tsc --noEmit  # type check (after a build, so route types exist)
```

Testing against the **Firebase emulators** (no real project needed) is described in `CLAUDE.md`.

## Connect Claude (MCP)

1. In The Margin → Settings → **Connect an AI app**, create a token (shown once).
2. Claude Code:
   ```bash
   claude mcp add --transport http studyhub http://localhost:3000/api/mcp --header "Authorization: Bearer <token>"
   ```
3. Ask: "What's due today in The Margin?" or "Make 10 flashcards on normalization in my DBMS deck."

Claude.ai's connector directory needs the app deployed on HTTPS and OAuth sign-in (planned).

## Deploy (Firebase App Hosting)

1. Fill in `apphosting.yaml` (replace `REPLACE_ME` with your public web config).
2. `npx firebase apphosting:secrets:set gemini-api-key --project <project-id>`
3. In the Firebase console → App Hosting → create a backend connected to this GitHub repo, or
   `npx firebase apphosting:backends:create --project <project-id>`.
4. Deploy rules: `npx firebase deploy --only firestore:rules --project <project-id>`.
5. Set a Google Cloud **budget alert** (Blaze bills a real card).

## Security notes

- Shares are snapshot copies in `shares/{code}`: anyone signed in can open one by code, nobody can list
  others' shares, only the owner can create or delete, nobody can edit.
- The AI daily limit is a Firestore transaction on a server-only `usage` document; App Check can be enforced.

- Firestore rules: each user can only read/write `users/{their uid}/…`; `connectorTokens` is server-only.
- AI keys only in server environment variables; AI routes verify the Firebase ID token and apply a daily limit.
- AI output is validated before use (`cleanExtraction`, `cleanCards`) and always reviewed by the user before saving.
- Connector tokens are stored as SHA-256 hashes; MCP tools are read + create only, checked like user input,
  and the endpoint rejects foreign `Origin`s (DNS-rebinding protection).
