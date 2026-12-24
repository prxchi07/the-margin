# The Margin

_Your semester, printed fresh each day._

**Live:** https://the-margin.web.app (click **Try the demo** — no sign-up, sample data, deleted when you leave)

An all-in-one study app for college students that **sets itself up for your field of study**: tasks, focus timer,
flashcards with spaced repetition, subjects and syllabus, attendance with a bunk calculator, grades and CGPA,
a revision calendar, pages for notes and files, and an AI assistant that answers from *your* syllabus and notes.

![Front page](docs/screenshots/front-page.png)

**Why I built it:** at university I tracked attendance in one app, tasks in another, flashcards in a third and my
syllabus on paper. None of them knew my exam was in six days and two units were still open. The Margin puts it all in
one place and writes a "front page" each morning about what matters most today.

Built with **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS 4**, **Firebase** (Auth, Firestore,
Storage, App Hosting), **Gemini** and **three.js** (React Three Fiber).

## Screenshots

| | |
|---|---|
| ![A subject with its syllabus](docs/screenshots/subject.png) **Subject**: syllabus checklist, attendance, exam countdown, AI syllabus import | ![Attendance](docs/screenshots/attendance.png) **Attendance**: one-tap marking, "you can skip 2" / "attend the next 9" |
| ![Grades](docs/screenshots/grades.png) **Grades**: projected SGPA, CGPA and the SGPA you need for your target | ![Calendar](docs/screenshots/calendar.png) **Calendar**: exams, deadlines and an automatic revision plan |
| ![Focus timer](docs/screenshots/focus.png) **Focus timer**: the picture changes per field (a terminal for engineering) | ![Pet](docs/screenshots/pet.png) **Pet**: a 3D companion that celebrates when you finish things |

<img src="docs/screenshots/phone.png" alt="Phone layout" width="260">

Works on phones too (installable as an app), with a bottom menu.

## Features

| Area | What it does |
|---|---|
| Set-up per field | 7 fields (Engineering, Medical, Commerce, Management, Law, Sciences, Arts) + Other, and branches inside them. Your field decides the tools, words, 3D scene, colours and timer. All from config files, no special cases in components. |
| Front page | A newspaper-style dashboard. The lead story is written from your data by rules (close exam, low attendance, overdue tasks…). |
| Tasks | Priorities, due dates, subtasks, repeating tasks. **Quick add**: "DBMS quiz friday high". |
| Focus timer | Pomodoro or custom lengths, linked to a task, survives reloads. |
| Flashcards | Decks with **SM-2 spaced repetition** and AI-generated cards (you review them before they're saved). |
| Subjects and syllabus | Units and topics, exam dates, credits. **AI import** from a syllabus PDF, Word file or photo, matched to the right subject and merged without losing your ticks. |
| Attendance | Timetable (or import a photo of it), one-tap marking, % per subject, bunk calculator, custom minimum %. |
| Grades | Marks per assessment, projected grade, SGPA/CGPA, "you need X in the end-term". |
| Calendar | Exams, deadlines, holidays and a revision plan spread over the days before each exam. |
| Pages | Notion-style pages inside each subject: headings, lists, tables, files, and **dictation** with the microphone. |
| AI assistant | Answers from **your** syllabus and notes (retrieval with BM25), streams its answer and shows its sources. |
| Semesters | Start a new semester: the old one is archived (never deleted) and its SGPA goes into your CGPA. |
| Trash | Everything you delete can be restored for 30 days. |
| Mood and pet | A private mood log (never sent to the AI) and a 3D pet that only ever gains, no guilt mechanics. |
| Sharing | Share a deck or timetable with an 8-character code. |
| Demo | "Try the demo" creates a guest account with a sample semester dated from today; it deletes itself afterwards. |
| Your data | Export everything as JSON, or delete your account and all data. |
| MCP connector | Claude and other MCP clients can use your study data through 14 tools: read subjects, timetable, grades, revision plan and notes, quiz you on due cards, add tasks, cards and pages, tick topics. No deletes, a daily limit, and never the mood log. |

## Engineering highlights

The parts I'd talk about in an interview:

- **Config-driven design.** Fields, branches, themes, menus and page starters are data in `src/config/`. Adding a field
  is one new entry, not new components. `useLook()` layers field → branch → your own choices.
- **Pure, tested logic.** SM-2, attendance maths, grade projection, the revision planner, BM25 retrieval, syllabus
  matching and the trash rules are plain functions in `src/lib/` with unit tests. The UI only calls them.
- **Security first.** Firestore and Storage rules allow each user only their own data. AI routes check the Firebase ID
  token, apply daily limits (stricter for guests) and never trust AI output: it's validated, then the user reviews it.
  Uploads are checked by their first bytes, not just the file name. Security headers and an exact-match CORS list.
- **Safe deletes.** Deleting copies the data into a trash document first, then deletes, in that order, so nothing is
  lost if the second step fails. Semesters are archived, never deleted.
- **Hosting around a limit.** The short address is a Firebase Hosting rewrite that buffers responses, so the streaming
  AI chat and large uploads go straight to the App Hosting server with CORS.
- **Updates without a hard refresh.** Each build gets an id; open tabs notice a new one and reload only when it's safe
  (never during an upload or an open dialog).
- **Performance.** The 3D scenes use instancing and a 30 fps loop; the corner pet drops to fewer frames when idle.
  three.js is only loaded on the pages that need it.

## Architecture

```
Browser (React client components)
  ├─ Firestore / Storage SDK ──► users/{uid}/…  (security rules: owner only)
  └─ fetch + ID token ──► Next.js route handlers (server only)
        ├─ /api/ai/*, /api/import-*   ──► AI provider (Gemini, with fallback models)
        ├─ /api/account, /api/demo, /api/feedback, /api/version
        └─ /api/mcp  ◄── Claude / other MCP clients (Bearer connector token)
              └─ Firebase Admin SDK, always scoped to the token owner's uid

the-margin.web.app (Firebase Hosting) ──rewrite──► App Hosting (Cloud Run, us-central1)
streaming + uploads ─────────────────────────────► App Hosting address directly (CORS)
```

- `src/app/` routes · `src/components/` UI · `src/hooks/` data hooks (components never use Firestore paths)
- `src/lib/` pure logic (tested) · `src/lib/server/` server-only code · `src/config/` the data that shapes the app
- Design tokens (CSS variables) in `src/app/globals.css`; every theme is another set of values.

## Tests

- **204 unit tests** (Vitest) for the logic in `src/lib/`.
- **17 end-to-end journeys** (Playwright), each run on a desktop and a phone screen, clicking through the real app
  against the Firebase emulators.
- GitHub Actions runs lint, type check, unit tests, build and the end-to-end tests on every push.

## Run it locally

Requirements: Node.js 22+, a Firebase project (Auth with Google sign-in, Firestore, Storage).

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

`.env.local` (never commit it):

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Sign-in and data (public web config). |
| `GEMINI_API_KEY` | AI features. Server only: no `NEXT_PUBLIC_` prefix. Optional `GEMINI_MODEL`. |
| `OPENROUTER_API_KEY` | Optional second AI provider. |
| `AI_DAILY_LIMIT` | AI requests per user per day (default 30). |
| `APP_TIMEZONE` | "Today" for the server (default `Asia/Kolkata`). |

No Firebase project? The app runs against the **Firebase emulators** too (steps in `CLAUDE.md`).

```bash
npm run lint        # ESLint
npx tsc --noEmit    # type check
npm test            # unit tests
npm run test:e2e    # end-to-end tests (emulators)
npm run build       # production build
```

## Deploy

Firebase App Hosting, deployed from local source (`firebase.json` → `apphosting`):

1. Put your public web config in `apphosting.yaml`.
2. `npx firebase apphosting:secrets:set gemini-api-key --project <project-id>`
3. `npx firebase deploy --only apphosting:the-margin --project <project-id>`
4. Rules: `npx firebase deploy --only firestore:rules,storage --project <project-id>`
5. Set a Google Cloud **budget alert** (the Blaze plan bills a real card).

Day-to-day running, costs and troubleshooting: [`OWNER_GUIDE.md`](OWNER_GUIDE.md).

## Privacy

What's stored and what's sent to the AI: [privacy page](https://the-margin.web.app/privacy.html).
Mood entries never leave your account and are never sent to any AI.
