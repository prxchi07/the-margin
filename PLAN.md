# The Margin (formerly StudyHub) — Project Plan

> Working name. An all-in-one study app that **sets itself up for your field**, tracks your
> semester (syllabus, attendance, tasks, focus, revision), and connects to AI — both inside
> the app and from Claude/ChatGPT via an MCP connector.

_Last updated: 2026-12-01 · Status: all 7 phases built; deploy, OAuth and real-AI testing pending._

---

## 1. Goals

- Solve a real problem for real students (starting with Amity / Amizone users), and get 20–30 classmates using it.
- Be deployable, secure, and explainable line by line in an interview.
- Stand out from typical to-do/Pomodoro student projects through: field-aware setup, a multi-provider
  AI design, RAG over the user's own syllabus, a real algorithm (SM-2), an MCP connector, and theming.

**Positioning:** Notion is flexible but you build it yourself; Anki/AMBOSS are powerful but cover one
field or one job. StudyHub sets itself up for *your* field in about a minute and covers the whole semester.

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js + TypeScript + Tailwind | Same stack as previous projects; React pages + server routes in one project |
| Auth | Firebase Auth (Google sign-in) | No password handling on our side |
| Database | Firestore | Per-user documents, live sync, no server to manage |
| File storage | Firebase Storage | Syllabus PDFs, notes, diagram images |
| Server code | Next.js API routes (+ Cloud Functions for scheduled jobs later) | Keeps AI API keys off the browser |
| Hosting | Firebase App Hosting | Runs Next.js; one platform for everything. Already on Blaze plan. |
| AI (in-app) | Gemini free tier first → AI adapter with Claude / OpenAI / OpenRouter | Free to start; adapter makes providers swappable |
| AI (external) | MCP server | Lets Claude / ChatGPT use StudyHub on the user's own subscription |

**Rules:** API keys only in `.env` (gitignored) and server code — never in browser code.
Set a Google Cloud **budget alert** (e.g. ₹500/month) because Blaze bills a real card.

---

## 3. Features

### Core modules
1. **Dashboard** — today's tasks, deadlines, exam countdowns, attendance warnings, cards due, streak.
2. **Subjects & syllabus** — subjects with credits, faculty, exam dates; upload syllabus PDF → AI splits it
   into units/topics as a checklist; progress per unit; notes per subject.
3. **Attendance** — one-tap present/absent from the weekly timetable; % per subject and overall;
   **bunk calculator** ("can skip 2" / "attend next 5"); alerts near the limit.
   - Minimum % is **customisable**: a university-level rule set in onboarding (Amity suggests 75%,
     anyone can type their own) + an optional **per-subject override** (e.g. labs).
4. **Tasks** — priority, due date, subject tag, subtasks, repeating tasks; filters (Today, Week, Overdue, Subject).
5. **Focus timer** — Pomodoro or custom lengths; linked to a task/subject; sessions logged automatically.
6. **Flashcards** — decks per subject; text / formula / diagram cards; **SM-2 spaced repetition**;
   quiz mode; AI-generated cards from notes/syllabus.
7. **Trackers (boards)** — kanban (To do / Doing / Done) for projects, presentations, moots, internships.
8. **AI assistant** — provider dropdown; chat that answers from *your* syllabus and notes (RAG) and shows
   its source; one-click actions: explain simply, make flashcards, quiz me, revision plan.
9. **Stats** — study hours per subject, streaks, flashcard accuracy, attendance history.
10. **Accounts & sync** — Google sign-in, data synced across devices (mobile via browser).

### Not in v1 (on purpose)
- Amizone scraper (no official API; password-on-server risk; may break uni IT rules). Possible later as a
  **local-only** script with credentials in a local `.env`, only after checking it's allowed.
- Native mobile app, group study / sharing, public shared decks.

---

## 4. Onboarding & field profiles

### Onboarding (after first login, ~1 minute, every step skippable, editable in Settings)
1. Name and university → fills in the default attendance rule (editable).
2. Field (one of the 7 below, or Other).
3. Course and year (e.g. B.Tech CSE (AIML), 2nd year).
4. Subjects — add by hand or upload a syllabus and let the AI fill them in.
5. Goal — semester exams, placements, competitive exams, general learning (changes dashboard priorities).
6. Theme.

### The 7 fields (v1)
Chosen using AISHE 2021-22 enrolment data (Arts 34.2%, Science 14.8%, Commerce 13.3%, Engineering 11.8%
of UG enrolment) plus fields with very specific study needs.

| Field | Inspired by | Field-specific features | Dashboard focus | AI style |
|---|---|---|---|---|
| Engineering & tech | Notion, LeetCode | Projects kanban, coding streak, lab file tracker, formula sheets | Deadlines, projects, DSA streak | Examples and code |
| Medical & health | Anki, AMBOSS | Diagram cards (hide a label), MCQ practice, clinical postings log | Cards due, exam countdown | Clinical relevance, mnemonics |
| Commerce & finance | Practice-question apps | Numerical practice tracker, formula/standards sheets, CA attempt planner | Practice done vs pending | Worked numericals |
| Management | Notion, Todoist | Case-study tracker, presentations/group-work board, internship tracker | Presentations, applications | Real company examples |
| Law | Quimbee, RemNote | Case-brief template, statutes/sections cards, moot prep tracker | Readings, moots, exams | IRAC format |
| Pure sciences | Anki, practice sites | Formula/derivation cards, lab records, problem sets | Problem sets, labs | Step-by-step derivations |
| Arts & humanities | Notion, RemNote | Reading list, essay planner (outline → draft → final), quotes/references bank | Readings, essays | Arguments, context, citations |

### Design: config-driven, not separate apps
All field features reduce to **6 reusable building blocks**:
1. Templated notes (case brief, essay outline, lab record)
2. Flashcards (text / formula / diagram)
3. Practice tracker (coding, MCQ, numericals, problem sets)
4. Board / tracker (projects, presentations, moots, internships)
5. Reading list (books, articles, cases)
6. Logbook (clinical postings, labs)

A **field profile** is a small file in code (`profiles/engineering.ts`, …) that says which modules are on,
what they're called, default templates, dashboard widgets and AI style. New field = new profile file.
Navigation, layout and core UI stay the same for everyone.
_(Open/Closed principle; config-driven design.)_

**Rollout:** build and test all modules with the Engineering profile first; switch on the other six after a
10-minute user interview with one student from each field ("walk me through how you study for an exam").

---

## 5. Themes

One set of components; each theme is a **theme pack** (in code, `themes/forest.ts`, …) that sets
**design tokens** (CSS variables: colours, fonts, radii, borders), background art/animation, sound pack,
wording ("Task" vs "Quest"), and the timer visual.

| Theme | Look | Timer visual | Wording |
|---|---|---|---|
| Minimal (light/dark) | Clean, neutral | Ring | Standard |
| Forest | Greens, soft serif, pill buttons, leaves | A tree grows while you focus | "Plant a session" |
| Rain | Deep blue, glass panels, raindrops, rain sound | Rain intensity | "Pause and listen" |
| Game | Retro pixel font, square chunky borders | XP bar fills | "Quest", "XP", "Bunks left" (hearts) |
| Later | Space, Lo-fi café, Ocean, Sakura | | |

**Rules:** free-licensed or code-drawn assets only (licence recorded in repo; nothing copied from existing
apps/games); WCAG contrast in every theme; animations off with "reduce motion"; animations pause when the
tab is hidden; sound off by default.
**Plan:** token system built in Phase 1; ship Minimal first; Forest/Rain/Game in the polish phase.
**Idea for later:** optional gamification (XP/levels from streaks) usable in any theme.

---

## 6. AI design

### In-app AI (Phase 5)
- One `AIProvider` interface, one class per provider (Gemini, Claude, OpenAI, OpenRouter) — Strategy pattern.
- Start with Gemini free tier. "Connect with OpenRouter" lets other users pay for their own usage.
- Calls go through Next.js API routes only; keys stay on the server.
- Daily request cap per user (server-written `usage` docs).
- **RAG:** syllabus/notes are split into chunks with embeddings; answers cite their source topic.
- Note: ChatGPT Plus / Claude Pro subscriptions do **not** include API access; API accounts are separate.

### Decisions made while building (2026-12-01)
- Retrieval uses **BM25** keyword ranking (no extra AI calls, explainable); embeddings are a later upgrade.
  The browser sends the user's syllabus/notes with each question; the server picks the best chunks.
- One daily AI limit shared by import, flashcards and assistant (default 30), in server memory for now.
- Chats are not saved (privacy + simplicity); `chats` collection stays in the model for later.
- MCP: hand-written JSON-RPC endpoint `/api/mcp` serving spec **2026-07-28** (stateless, `server/discover`)
  and 2025 clients (`initialize`). Auth with personal **connector tokens** (SHA-256 hashed, top-level
  `connectorTokens`, server-only via Admin SDK) until the app is hosted and OAuth is added.
- Building blocks are separate collections (`notes`, `practice`, `board`, `readings`, `logbook`) with typed
  fields instead of the generic `kind + fields{}` idea: simpler types, same reuse via field profiles.
- Review history: one counter doc per day (`reviewDays/{date}`: reviews, remembered).

### MCP connector (Phase 6)
- StudyHub exposes an MCP server so Claude / ChatGPT (paid plans, connector support permitting) can read
  the user's syllabus, attendance and tasks, and create flashcards/tasks — on the user's own subscription.
- Shared "study actions" layer (`getSyllabus`, `createFlashcards`, …) used by both in-app AI and MCP (DRY).
- Catches: needs OAuth login for the MCP server (hardest part), must be publicly hosted (HTTPS),
  **prompt-injection** risk → limited tools: read + create only, **no delete**.
- Re-check current plan/connector rules for Claude and ChatGPT before building.

---

## 7. Data model (Firestore)

Everything a user owns lives under `users/{userId}`. Field profiles and theme packs live in code, not the DB.

```
users/{userId}
  ├─ settings/profile               name, university, attendanceRule (percent, user-editable, e.g. 75),
  │                                 field, course, year, goal, theme (system|light|dark), onboardingDone
  │                                 (built 2026-12-01; later: aiProvider, soundOn, reduceMotion)
  ├─ settings/timer                 focus/break lengths, chime
  ├─ subjects/{subjectId}           name, code, credits, faculty, color, examDates[],
  │                                 minAttendance? (overrides attendanceRule),
  │                                 attended, totalClasses (counters),
  │                                 syllabus: { units: [ { title, topics: [ { title, done } ] } ] }
  ├─ timetable/{slotId}             subjectId, day (0=Mon…6=Sun), start, end ("HH:MM"), type (lecture | lab | tutorial), room
  ├─ attendance/{recordId}          subjectId, date, status (present | absent | cancelled), slotId|null
  │                                 (id = "date_slotId" for timetable classes, so re-marking replaces)
  ├─ tasks/{taskId}                 title, subjectId?, priority, dueDate, status, subtasks[], repeat
  ├─ focusSessions/{sessionId}      startedAt, minutes, subjectId?, taskId?
  ├─ decks/{deckId}                 name, subjectId?, cardCount
  ├─ cards/{cardId}                 deckId, type (text | formula | diagram), front, back, imageUrl?,
  │                                 ease, intervalDays, reps, dueAt (SM-2)
  ├─ notes/{noteId}                 template, title, subjectId, sections{key: text}, createdAt, updatedAt
  ├─ practice/{logId}               kind, date, count, correct|null, subjectId, note
  ├─ board/{itemId}                 title, status (todo | doing | done), dueDate, subjectId, link, notes, order
  ├─ readings/{itemId}              title, author, kind (book | article | case | paper | video | other),
  │                                 status (toRead | reading | done), subjectId, link, notes
  ├─ logbook/{entryId}              kind, date, title, hours|null, subjectId, notes
  ├─ reviewDays/{date}              reviews, remembered (counters, for Stats)
  ├─ files/{fileId}                 name, storagePath, subjectId, purpose (syllabus | notes)
  │    └─ chunks/{chunkId}          text, embedding (RAG)
  ├─ chats/{chatId}                 title, provider
  │    └─ messages/{msgId}          role, content, sources[]
  └─ usage/{date}                   aiRequests (server-written only; not used yet — limit is in memory)
connectorTokens/{sha256}            uid, label, createdAt, lastUsedAt (server-only; rules deny browsers)
```

### Key decisions
| Decision | Why | Trade-off |
|---|---|---|
| Everything under `users/{userId}` | One simple security rule | Sharing needs a separate top-level collection later |
| Syllabus embedded in subject doc | Always shown together; small (1 MB doc limit) | Cross-subject topic search is harder (not needed) |
| Cards top-level with `deckId` | "All cards due today" is one query | Deleting a deck must delete its cards separately |
| `attended` / `totalClasses` counters on subject | Dashboard reads are instant (denormalization) | Record + counter updated together in a batch write |
| Building blocks share `kind` + `fields{}` | Same code serves all 7 fields | Code must validate `fields` |
| `usage` server-write only | Users can't edit their own AI quota | — |

### Attendance maths (pure functions, unit-tested)
Rule `r` = subject's `minAttendance` ?? user's `attendanceRule` (e.g. 0.75), `a` = attended, `t` = total.
- Can still skip = `floor(a / r − t)` (e.g. a=22, t=25, r=0.75 → 4)
- Must attend to recover = `ceil((r·t − a) / (1 − r))` (e.g. a=18, t=25, r=0.75 → 3)

### Security rules (summary)
- Users read/write only `users/{theirOwnId}/**`.
- `usage` is read-only for users.
- MCP tokens (Phase 6) in a separate server-only collection.

---

## 8. Screens

All main screens mocked up (in chat): Dashboard, Attendance, Flashcards review, Focus timer, AI assistant,
Tasks, Subjects & syllabus, Trackers (kanban), Stats, Onboarding, Settings; theme previews (Forest, Rain, Game).
Mobile: sidebar becomes a bottom tab bar.

| Screen | Key design decisions |
|---|---|
| Dashboard | Answers "what should I do now?": tasks, warnings, cards due on one screen |
| Attendance | Shows the action ("attend next 5"), not just the % |
| Flashcards | Buttons show when the card returns (spaced repetition made visible) |
| AI assistant | Provider dropdown; answers show their source ("from your DBMS syllabus · unit 3") |
| Tasks | Overdue section on top in red; filter chips; **quick add** that understands dates and priority words ("Maths quiz Friday high") |
| Subjects | Header stats (syllabus %, attendance, exam countdown); units expand into topic checkboxes; "Make flashcards" per topic; tabs: Syllabus · Notes · Flashcards · Attendance |
| Trackers | Kanban columns; board name comes from the field profile (Projects / Presentations / Moots / Internships); GitHub link + progress on cards |
| Stats | Week / Month / Semester toggle; focus hours per day; time by subject; flashcard reviews, accuracy, streak |
| Onboarding | 6 steps with progress bar; field picker grid; tells you what you'll get; Skip always available |
| Settings | Editable minimum attendance + per-subject overrides; theme picker; field, AI provider with daily usage, sound/motion; connector status |

---

## 9. Build phases

Each phase ends with something working. A "session" ≈ 1–2 hours.

| # | Phase | Outcome | Effort |
|---|---|---|---|
| 1 | Setup, layout, design-token system, tasks, focus timer, flashcards + SM-2 (browser storage) | Usable offline study tools | ✅ Done |
| 2 | Firebase Auth + Firestore + security rules; onboarding; field-profile system | Synced, personalised accounts | ✅ Done |
| 3 | Subjects, syllabus checklist, timetable, attendance + bunk calculator | Amity-specific core | ✅ Done 2026-12-01 |
| 4 | Building blocks (notes, practice, trackers, readings, logs), dashboard, stats | Everything in one view | ✅ Done 2026-12-01 |
| 5 | In-app AI: Gemini → AI adapter + OpenRouter; syllabus PDF → topics; RAG | AI inside StudyHub | ✅ Built (real-AI test pending) |
| 6 | MCP connector: read tools, safe create tools, OAuth | StudyHub inside Claude / ChatGPT | ✅ Built with connector tokens; OAuth not needed (claude.ai accepts a token header) |
| 7 | Themes (Forest, Rain, Game), other field profiles, tests, deploy, README, invite classmates | Live with real users | ✅ Built; deploy + classmates pending |

---

## 10. Interview talking points
- Server-side API keys and why AI isn't called from the frontend.
- Strategy pattern for AI providers; Open/Closed principle for field profiles.
- Design tokens for theming without duplicating components.
- RAG, embeddings and citing sources.
- SM-2 spaced repetition algorithm.
- Denormalization and NoSQL vs SQL trade-offs; Firestore security rules.
- OAuth and prompt-injection defence for the MCP server.
- User interviews and real usage numbers.

**Resume line (draft):** Built StudyHub, an AI-powered, field-adaptive study platform (Next.js, Firebase,
Gemini/Claude/OpenAI APIs, MCP) with RAG over course syllabi, SM-2 spaced repetition and attendance
analytics; used by N students.

---

## 11. Open questions / next steps
- [x] Final app name: **The Margin** (decided 2026-12-01). Design: newspaper front page on notebook paper.
- [x] Mock up remaining screens (Tasks, Subjects, Trackers, Stats, Onboarding, Settings).
- [ ] Set up Google Cloud budget alert.
- [x] Create a Gemini API key (free tier) before Phase 5.
- [x] Check current MCP spec before Phase 6 (2026-07-28). Claude.ai connector directory needs OAuth + HTTPS.
- [ ] Line up one student per field for user interviews.
- [x] Build phases 1–7.
- [x] Firestore-backed AI limit, demo mode, grades, calendar/planner, sharing, CI + E2E (2026-12-01).
- [ ] Deploy to App Hosting; push reminders (FCM); embeddings.
